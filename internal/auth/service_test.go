package auth

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/HetulMistry/Mailonym/internal/config"
)

func TestTokenAndEmail(t *testing.T) {
	a, err := token()
	if err != nil || len(a) != 64 {
		t.Fatal("invalid token")
	}
	b, err := token()
	if err != nil || a == b {
		t.Fatal("token collision")
	}
	for _, value := range []string{"User <user@example.com>", "x@example.com\r\nBcc:evil@example.com", "bad", strings.Repeat("x", 255) + "@example.com"} {
		if _, err := normalizedEmail(value); err == nil {
			t.Fatalf("accepted %q", value)
		}
	}
	email, err := normalizedEmail(" User@Example.com ")
	if err != nil || email != "user@example.com" {
		t.Fatalf("got %q %v", email, err)
	}
}

func TestSessionCookieAndOrigin(t *testing.T) {
	service := Service{Config: config.Config{PublicURL: "https://mail.example.com"}}
	recorder := httptest.NewRecorder()
	service.setCookie(recorder, "example")
	cookie := recorder.Result().Cookies()[0]
	if !cookie.HttpOnly || !cookie.Secure || cookie.SameSite != http.SameSiteLaxMode {
		t.Fatal("insecure session cookie")
	}
	request := httptest.NewRequest("POST", "https://mail.example.com/api/v1/auth/logout", nil)
	request.Header.Set("Origin", "https://other.example.com")
	if service.sameOrigin(request) {
		t.Fatal("accepted cross-site request")
	}
	request.Header.Set("Origin", "https://mail.example.com")
	if !service.sameOrigin(request) {
		t.Fatal("rejected same origin")
	}
}
