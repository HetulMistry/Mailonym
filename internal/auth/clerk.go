package auth

import (
	"context"
	"crypto"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"io"
	"math/big"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

type clerkClaims struct {
	Issuer    string `json:"iss"`
	Subject   string `json:"sub"`
	Session   string `json:"sid"`
	Party     string `json:"azp"`
	Expires   int64  `json:"exp"`
	NotBefore int64  `json:"nbf"`
}

type clerkKey struct {
	ID   string `json:"kid"`
	Type string `json:"kty"`
	N    string `json:"n"`
	E    string `json:"e"`
}

// Verification keys come exclusively from this instance's authenticated Clerk API.
// Token-controlled URLs and algorithms are never used.
func verifyClerkToken(raw, issuer, origin string, keys []clerkKey, now time.Time) (clerkClaims, error) {
	var claims clerkClaims
	invalid := errors.New("invalid Clerk session")
	parts := strings.Split(raw, ".")
	if len(raw) > 16384 || len(parts) != 3 {
		return claims, invalid
	}
	var header struct {
		Algorithm string `json:"alg"`
		Key       string `json:"kid"`
	}
	decode := func(part string, target any) error {
		data, err := base64.RawURLEncoding.DecodeString(part)
		if err != nil {
			return err
		}
		return json.Unmarshal(data, target)
	}
	if decode(parts[0], &header) != nil || header.Algorithm != "RS256" || header.Key == "" {
		return claims, invalid
	}
	signature, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil {
		return claims, invalid
	}
	digest := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
	verified := false
	for _, key := range keys {
		if key.ID != header.Key || key.Type != "RSA" {
			continue
		}
		n, errN := base64.RawURLEncoding.DecodeString(key.N)
		e, errE := base64.RawURLEncoding.DecodeString(key.E)
		if errN != nil || errE != nil || len(n) < 256 || len(e) == 0 || len(e) > 4 {
			continue
		}
		exponent := new(big.Int).SetBytes(e).Int64()
		if exponent < 3 || exponent > 2147483647 {
			continue
		}
		verified = rsa.VerifyPKCS1v15(&rsa.PublicKey{N: new(big.Int).SetBytes(n), E: int(exponent)}, crypto.SHA256, digest[:], signature) == nil
		if verified {
			break
		}
	}
	if !verified || decode(parts[1], &claims) != nil || claims.Issuer != issuer || claims.Party != origin || claims.Subject == "" || len(claims.Subject) > 255 || claims.Session == "" || claims.Expires <= now.Unix() || claims.NotBefore > now.Unix() {
		return clerkClaims{}, invalid
	}
	return claims, nil
}

func (s *Service) clerkGet(ctx context.Context, path string, target any) error {
	r, err := http.NewRequestWithContext(ctx, http.MethodGet, "https://api.clerk.com/v1/"+path, nil)
	if err != nil {
		return err
	}
	r.Header.Set("Authorization", "Bearer "+s.Config.ClerkSecretKey)
	client := s.Client
	if client == nil {
		client = &http.Client{Timeout: 10 * time.Second, CheckRedirect: func(_ *http.Request, _ []*http.Request) error { return http.ErrUseLastResponse }}
	}
	response, err := client.Do(r)
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return errors.New("cannot reach Clerk")
	}
	return json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(target)
}

func (s *Service) ClerkExchange(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if s.Config.ClerkSecretKey == "" {
		http.NotFound(w, r)
		return
	}
	if !s.sameOrigin(r) {
		http.Error(w, "Invalid origin", http.StatusForbidden)
		return
	}
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	if !s.allowRequest("clerk:" + ip) {
		http.Error(w, "Too many requests", http.StatusTooManyRequests)
		return
	}
	raw := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	if raw == "" || raw == r.Header.Get("Authorization") || len(raw) > 16384 {
		http.Error(w, "Invalid session", http.StatusUnauthorized)
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	var keys struct {
		Keys []clerkKey `json:"keys"`
	}
	if s.clerkGet(ctx, "jwks", &keys) != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	claims, err := verifyClerkToken(raw, s.Config.ClerkIssuer(), strings.TrimRight(s.Config.PublicURL, "/"), keys.Keys, time.Now())
	if err != nil {
		http.Error(w, "Invalid session", http.StatusUnauthorized)
		return
	}
	var session struct {
		Status string `json:"status"`
		UserID string `json:"user_id"`
	}
	if s.clerkGet(ctx, "sessions/"+url.PathEscape(claims.Session), &session) != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	if session.Status != "active" || session.UserID != claims.Subject {
		http.Error(w, "Invalid session", http.StatusUnauthorized)
		return
	}
	var user struct {
		ID      string `json:"id"`
		Primary string `json:"primary_email_address_id"`
		Emails  []struct {
			ID           string `json:"id"`
			Email        string `json:"email_address"`
			Verification struct {
				Status string `json:"status"`
			} `json:"verification"`
		} `json:"email_addresses"`
	}
	if s.clerkGet(ctx, "users/"+url.PathEscape(claims.Subject), &user) != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	email := ""
	for _, item := range user.Emails {
		if item.ID == user.Primary && item.Verification.Status == "verified" {
			email, _ = normalizedEmail(item.Email)
		}
	}
	if user.ID != claims.Subject || email == "" {
		http.Error(w, "Verified email required", http.StatusUnauthorized)
		return
	}
	tx, err := s.DB.Begin(ctx)
	if err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	defer func() { _ = tx.Rollback(ctx) }()
	// Serialize first sign-ins for the same Clerk subject without merging by email.
	_, err = tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtextextended($1,0))`, "clerk:"+claims.Subject)
	var userID string
	if err == nil {
		err = tx.QueryRow(ctx, `SELECT user_id::text FROM auth_identities WHERE provider='clerk' AND subject=$1`, claims.Subject).Scan(&userID)
	}
	if errors.Is(err, pgx.ErrNoRows) {
		userID, err = tokenUUID()
		if err == nil {
			_, err = tx.Exec(ctx, `INSERT INTO users(id,email) VALUES ($1,$2)`, userID, email)
		}
		if err == nil {
			_, err = tx.Exec(ctx, `INSERT INTO auth_identities(provider,subject,user_id) VALUES ('clerk',$1,$2)`, claims.Subject, userID)
		}
	}
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			http.Error(w, "Could not create account. Try your existing sign-in method.", http.StatusConflict)
		} else {
			http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		}
		return
	}
	value, err := s.createSession(ctx, tx, userID)
	if err == nil {
		err = tx.Commit(ctx)
	}
	if err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	s.setCookie(w, value)
	w.WriteHeader(http.StatusNoContent)
}
