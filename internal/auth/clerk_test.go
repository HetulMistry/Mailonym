package auth

import (
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"math/big"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/HetulMistry/Mailonym/internal/config"
)

func TestClerkTokenVerification(t *testing.T) {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	enc := base64.RawURLEncoding.EncodeToString
	keys := []clerkKey{{ID: "test", Type: "RSA", N: enc(key.N.Bytes()), E: enc(big.NewInt(int64(key.E)).Bytes())}}
	now := time.Now()
	valid := clerkClaims{Issuer: "https://instance.clerk.accounts.dev", Subject: "user_test", Session: "sess_test", Party: "https://mail.example.com", Expires: now.Unix() + 60, NotBefore: now.Unix() - 10}
	sign := func(claims clerkClaims, algorithm string) string {
		header, _ := json.Marshal(map[string]string{"alg": algorithm, "kid": "test"})
		body, _ := json.Marshal(claims)
		message := enc(header) + "." + enc(body)
		digest := sha256.Sum256([]byte(message))
		signature, err := rsa.SignPKCS1v15(rand.Reader, key, crypto.SHA256, digest[:])
		if err != nil {
			t.Fatal(err)
		}
		return message + "." + enc(signature)
	}
	for _, tc := range []struct {
		name      string
		change    func(*clerkClaims)
		algorithm string
		ok        bool
	}{
		{"valid", func(_ *clerkClaims) {}, "RS256", true},
		{"expired", func(c *clerkClaims) { c.Expires = now.Unix() }, "RS256", false},
		{"future", func(c *clerkClaims) { c.NotBefore = now.Unix() + 60 }, "RS256", false},
		{"wrong issuer", func(c *clerkClaims) { c.Issuer = "https://evil.example" }, "RS256", false},
		{"wrong origin", func(c *clerkClaims) { c.Party = "https://evil.example" }, "RS256", false},
		{"missing origin", func(c *clerkClaims) { c.Party = "" }, "RS256", false},
		{"missing session", func(c *clerkClaims) { c.Session = "" }, "RS256", false},
		{"algorithm confusion", func(_ *clerkClaims) {}, "HS256", false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			claims := valid
			tc.change(&claims)
			_, err := verifyClerkToken(sign(claims, tc.algorithm), valid.Issuer, valid.Party, keys, now)
			if (err == nil) != tc.ok {
				t.Fatalf("unexpected verification: %v", err)
			}
		})
	}
	raw := sign(valid, "RS256")
	if _, err = verifyClerkToken(raw+"x", valid.Issuer, valid.Party, keys, now); err == nil {
		t.Fatal("accepted tampered signature")
	}
	if _, err = verifyClerkToken(raw, valid.Issuer, valid.Party, nil, now); err == nil {
		t.Fatal("accepted unknown key")
	}
}

func TestClerkExchangeRejectsBeforeProvider(t *testing.T) {
	for _, tc := range []struct {
		name, secret, origin, token string
		status                      int
	}{
		{"disabled", "", "https://mail.example.com", "Bearer fake", 404},
		{"cross origin", "secret", "https://evil.example", "Bearer fake", 403},
		{"missing origin", "secret", "", "Bearer fake", 403},
		{"missing token", "secret", "https://mail.example.com", "", 401},
	} {
		t.Run(tc.name, func(t *testing.T) {
			service := Service{Config: config.Config{PublicURL: "https://mail.example.com", ClerkSecretKey: tc.secret}}
			request := httptest.NewRequest("POST", "/api/v1/auth/clerk/exchange", nil)
			request.Header.Set("Origin", tc.origin)
			request.Header.Set("Authorization", tc.token)
			response := httptest.NewRecorder()
			service.ClerkExchange(response, request)
			if response.Code != tc.status {
				t.Fatalf("got %d", response.Code)
			}
			if len(response.Result().Cookies()) != 0 {
				t.Fatal("created unauthorized cookie")
			}
		})
	}
}
