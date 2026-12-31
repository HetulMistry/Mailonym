//go:build integration

package integration

import (
	"bytes"
	"context"
	"crypto/sha256"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/HetulMistry/Mailonym/internal/auth"
	"github.com/HetulMistry/Mailonym/internal/config"
	"github.com/HetulMistry/Mailonym/internal/database"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestMagicLinkSingleUseAndSession(t *testing.T) {
	url := os.Getenv("MAILONYM_TEST_DATABASE_URL")
	if url == "" {
		t.Skip("set MAILONYM_TEST_DATABASE_URL to a disposable database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	if err = database.Migrate(ctx, pool, "up", io.Discard); err != nil {
		t.Fatal(err)
	}
	service := auth.Service{DB: pool, Config: config.Config{PublicURL: "http://127.0.0.1:8080"}}
	value := strings.Repeat("a", 64)
	digest := sha256.Sum256([]byte(value))
	email := "auth-integration-" + time.Now().Format("20060102150405.000000000") + "@example.test"
	_, err = pool.Exec(ctx, `INSERT INTO login_links(token_hash,email,expires_at) VALUES ($1,$2,now()+interval '10 minutes')`, digest[:], email)
	if err != nil {
		t.Fatal(err)
	}
	verify := func() *httptest.ResponseRecorder {
		request := httptest.NewRequest("POST", "http://127.0.0.1:8080/api/v1/auth/email/verify", bytes.NewBufferString(`{"token":"`+value+`"}`))
		request.Header.Set("Origin", "http://127.0.0.1:8080")
		response := httptest.NewRecorder()
		service.VerifyLink(response, request)
		return response
	}
	first := verify()
	if first.Code != 204 {
		t.Fatalf("first verify: %d %s", first.Code, first.Body.String())
	}
	if again := verify(); again.Code != 400 {
		t.Fatalf("replayed link: %d", again.Code)
	}
	cookie := first.Result().Cookies()[0]
	request := httptest.NewRequest("GET", "http://127.0.0.1:8080/api/v1/auth/session", nil)
	request.AddCookie(cookie)
	response := httptest.NewRecorder()
	service.Session(response, request)
	if response.Code != http.StatusOK || !strings.Contains(response.Body.String(), email) {
		t.Fatalf("session: %d %s", response.Code, response.Body.String())
	}
	logout := httptest.NewRequest("POST", "http://127.0.0.1:8080/api/v1/auth/logout", nil)
	logout.AddCookie(cookie)
	logout.Header.Set("Origin", "http://127.0.0.1:8080")
	service.Logout(httptest.NewRecorder(), logout)
	response = httptest.NewRecorder()
	service.Session(response, request)
	if response.Code != 401 {
		t.Fatalf("session survived logout: %d", response.Code)
	}
}
