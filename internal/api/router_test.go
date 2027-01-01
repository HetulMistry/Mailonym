package api

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func TestFoundationRoutes(t *testing.T) {
	for _, test := range []struct {
		path    string
		ready   bool
		status  int
		content string
	}{
		{"/health/live", false, http.StatusOK, `"status":"ok"`},
		{"/health/ready", true, http.StatusOK, `"status":"ok"`},
		{"/health/ready", false, http.StatusServiceUnavailable, `"type":"about:blank"`},
		{"/api/v1/version", true, http.StatusOK, `"version":"dev"`},
		{"/api/v1/missing", true, http.StatusNotFound, `"status":404`},
		{"/health/missing", true, http.StatusNotFound, `"status":404`},
		{"/future-app-route", true, http.StatusOK, "Mailonym"},
	} {
		t.Run(test.path, func(t *testing.T) {
			log := slog.New(slog.NewTextHandler(io.Discard, nil))
			assets := fstest.MapFS{"index.html": {Data: []byte("<h1>Mailonym</h1>")}}
			router := Router(log, func(context.Context) error {
				if test.ready {
					return nil
				}
				return errors.New("internal-database-host")
			}, assets)
			request := httptest.NewRequest(http.MethodGet, test.path, nil)
			request.Header.Set("Accept", "text/html")
			response := httptest.NewRecorder()
			router.ServeHTTP(response, request)
			body := response.Body.String()
			if response.Code != test.status || !strings.Contains(body, test.content) || strings.Contains(body, "internal-database-host") {
				t.Fatalf("unexpected result %d: %s", response.Code, body)
			}
			if response.Header().Get("X-Request-ID") == "" {
				t.Fatal("missing request ID")
			}
		})
	}
}

func TestOnlyLandingPageIsIndexable(t *testing.T) {
	assets := fstest.MapFS{"index.html": {Data: []byte("<h1>Mailonym</h1>")}}
	router := Router(slog.New(slog.NewTextHandler(io.Discard, nil)), func(context.Context) error { return nil }, assets)
	for path, want := range map[string]string{"/": "", "/login": "noindex", "/missing": "noindex"} {
		request := httptest.NewRequest(http.MethodGet, path, nil)
		request.Header.Set("Accept", "text/html")
		response := httptest.NewRecorder()
		router.ServeHTTP(response, request)
		if got := response.Header().Get("X-Robots-Tag"); got != want {
			t.Errorf("%s: X-Robots-Tag = %q, want %q", path, got, want)
		}
	}
}
