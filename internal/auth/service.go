package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/tls"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/mail"
	"net/smtp"
	"net/url"
	"strings"
	"sync"
	"time"

	"github.com/HetulMistry/Mailonym/internal/config"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Service struct {
	DB       *pgxpool.Pool
	Config   config.Config
	Client   *http.Client
	mu       sync.Mutex
	requests map[string]requestCount
}

type requestCount struct {
	count int
	until time.Time
}

func (s *Service) allowRequest(address string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.requests == nil {
		s.requests = make(map[string]requestCount)
	}
	now := time.Now()
	if len(s.requests) > 10000 {
		for key, item := range s.requests {
			if now.After(item.until) {
				delete(s.requests, key)
			}
		}
	}
	if len(s.requests) >= 10000 && s.requests[address].until.IsZero() {
		return false
	}
	item := s.requests[address]
	if now.After(item.until) {
		item = requestCount{until: now.Add(time.Hour)}
	}
	item.count++
	s.requests[address] = item
	return item.count <= 10
}

func token() (string, error) {
	var b [32]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "", err
	}
	return hex.EncodeToString(b[:]), nil
}

func hash(value string) [32]byte { return sha256.Sum256([]byte(value)) }

func normalizedEmail(value string) (string, error) {
	value = strings.ToLower(strings.TrimSpace(value))
	address, err := mail.ParseAddress(value)
	if err != nil || address.Address != value || len(value) > 254 || strings.ContainsAny(value, "\r\n") {
		return "", errors.New("invalid email")
	}
	return value, nil
}

func (s *Service) Available(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(map[string]any{"email": s.Config.SMTPAddress != "", "google": s.Config.ClerkSecretKey != "", "clerkPublishableKey": s.Config.ClerkPublishableKey})
}

func (s *Service) RequestLink(w http.ResponseWriter, r *http.Request) {
	if s.Config.SMTPAddress == "" {
		http.Error(w, "Email sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	if !s.allowRequest(ip) {
		http.Error(w, "Too many requests", http.StatusTooManyRequests)
		return
	}
	var input struct {
		Email string `json:"email"`
	}
	if json.NewDecoder(r.Body).Decode(&input) != nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}
	email, err := normalizedEmail(input.Email)
	if err != nil {
		http.Error(w, "Invalid email", http.StatusBadRequest)
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 8*time.Second)
	defer cancel()
	var recent bool
	err = s.DB.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM login_links WHERE email=$1 AND expires_at > now() + interval '9 minutes')`, email).Scan(&recent)
	if err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	if recent {
		w.WriteHeader(http.StatusAccepted)
		return
	}
	value, err := token()
	if err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	digest := hash(value)
	_, err = s.DB.Exec(ctx, `INSERT INTO login_links (token_hash,email,expires_at) VALUES ($1,$2,now() + interval '10 minutes')`, digest[:], email)
	if err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	link := strings.TrimRight(s.Config.PublicURL, "/") + "/verify?token=" + url.QueryEscape(value)
	body := "From: " + s.Config.SMTPFrom + "\r\nTo: " + email + "\r\nSubject: Sign in to Mailonym\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\nOpen this link to sign in. It expires in 10 minutes:\r\n" + link + "\r\n\r\nIf you did not request this, ignore the message.\r\n"
	if err = sendLink(s.Config.SMTPAddress, s.Config.SMTPFrom, email, body); err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	w.WriteHeader(http.StatusAccepted)
}

func sendLink(address, sender, recipient, body string) error {
	conn, err := net.DialTimeout("tcp", address, 5*time.Second)
	if err != nil {
		return err
	}
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(10 * time.Second))
	host, _, err := net.SplitHostPort(address)
	if err != nil {
		return err
	}
	client, err := smtp.NewClient(conn, host)
	if err != nil {
		return err
	}
	defer client.Close()
	if ok, _ := client.Extension("STARTTLS"); ok {
		if err = client.StartTLS(&tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}); err != nil {
			return err
		}
	} else if host != "127.0.0.1" && host != "localhost" && host != "mailpit" && host != "postfix" {
		return errors.New("SMTP relay must offer STARTTLS")
	}
	if err = client.Mail(sender); err != nil {
		return err
	}
	if err = client.Rcpt(recipient); err != nil {
		return err
	}
	writer, err := client.Data()
	if err != nil {
		return err
	}
	if _, err = io.WriteString(writer, body); err != nil {
		return err
	}
	if err = writer.Close(); err != nil {
		return err
	}
	return client.Quit()
}

func (s *Service) VerifyLink(w http.ResponseWriter, r *http.Request) {
	if !s.sameOrigin(r) {
		http.Error(w, "Invalid origin", http.StatusForbidden)
		return
	}
	var input struct {
		Token string `json:"token"`
	}
	if json.NewDecoder(r.Body).Decode(&input) != nil || len(input.Token) != 64 {
		http.Error(w, "Invalid link", http.StatusBadRequest)
		return
	}
	digest := hash(input.Token)
	ctx, cancel := context.WithTimeout(r.Context(), 8*time.Second)
	defer cancel()
	tx, err := s.DB.Begin(ctx)
	if err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	defer func() { _ = tx.Rollback(ctx) }()
	var email string
	err = tx.QueryRow(ctx, `UPDATE login_links SET consumed_at=now() WHERE token_hash=$1 AND consumed_at IS NULL AND expires_at>now() RETURNING email`, digest[:]).Scan(&email)
	if err != nil {
		http.Error(w, "Invalid or expired link", http.StatusBadRequest)
		return
	}
	var userID string
	err = tx.QueryRow(ctx, `SELECT id::text FROM users WHERE email=$1`, email).Scan(&userID)
	if errors.Is(err, pgx.ErrNoRows) {
		userID, err = tokenUUID()
		if err == nil {
			_, err = tx.Exec(ctx, `INSERT INTO users(id,email) VALUES ($1,$2)`, userID, email)
		}
	}
	if err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	cookie, err := s.createSession(ctx, tx, userID)
	if err == nil {
		err = tx.Commit(ctx)
	}
	if err != nil {
		http.Error(w, "Sign-in unavailable", http.StatusServiceUnavailable)
		return
	}
	s.setCookie(w, cookie)
	w.WriteHeader(http.StatusNoContent)
}

func tokenUUID() (string, error) {
	value, err := token()
	if err != nil {
		return "", err
	}
	value = value[:32]
	return fmt.Sprintf("%s-%s-4%s-8%s-%s", value[:8], value[8:12], value[13:16], value[17:20], value[20:32]), nil
}

func (s *Service) createSession(ctx context.Context, tx pgx.Tx, userID string) (string, error) {
	value, err := token()
	if err != nil {
		return "", err
	}
	digest := hash(value)
	_, err = tx.Exec(ctx, `INSERT INTO sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now() + interval '30 days')`, digest[:], userID)
	return value, err
}

func (s *Service) setCookie(w http.ResponseWriter, value string) {
	http.SetCookie(w, &http.Cookie{Name: "mailonym_session", Value: value, Path: "/", HttpOnly: true, Secure: strings.HasPrefix(s.Config.PublicURL, "https://"), SameSite: http.SameSiteLaxMode, MaxAge: 30 * 24 * 3600})
}

func (s *Service) sameOrigin(r *http.Request) bool {
	origin := r.Header.Get("Origin")
	return origin != "" && origin == strings.TrimRight(s.Config.PublicURL, "/")
}

func (s *Service) Session(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie("mailonym_session")
	if err != nil || len(cookie.Value) != 64 {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	digest := hash(cookie.Value)
	var email string
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()
	err = s.DB.QueryRow(ctx, `SELECT u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()`, digest[:]).Scan(&email)
	if err != nil {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(map[string]string{"email": email})
}

func (s *Service) Logout(w http.ResponseWriter, r *http.Request) {
	if !s.sameOrigin(r) {
		http.Error(w, "Invalid origin", http.StatusForbidden)
		return
	}
	cookie, err := r.Cookie("mailonym_session")
	if err == nil && len(cookie.Value) == 64 {
		digest := hash(cookie.Value)
		_, _ = s.DB.Exec(r.Context(), `DELETE FROM sessions WHERE token_hash=$1`, digest[:])
	}
	http.SetCookie(w, &http.Cookie{Name: "mailonym_session", Path: "/", MaxAge: -1, HttpOnly: true, Secure: strings.HasPrefix(s.Config.PublicURL, "https://"), SameSite: http.SameSiteLaxMode})
	w.WriteHeader(http.StatusNoContent)
}
