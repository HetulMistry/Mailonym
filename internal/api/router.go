package api

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"io/fs"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/HetulMistry/Mailonym/internal/auth"
	"github.com/HetulMistry/Mailonym/internal/version"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
)

func Router(log *slog.Logger, ready func(context.Context) error, assets fs.FS, authService ...*auth.Service) http.Handler {
	router := chi.NewRouter()
	router.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			requestID := rand.Text()
			w.Header().Set("X-Request-ID", requestID)
			w.Header().Set("X-Content-Type-Options", "nosniff")
			w.Header().Set("Referrer-Policy", "no-referrer")
			w.Header().Set("Content-Security-Policy", "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
			if len(authService) > 0 && authService[0] != nil && authService[0].Config.ClerkIssuer() != "" {
				origin := authService[0].Config.ClerkIssuer()
				w.Header().Set("Content-Security-Policy", "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' "+origin+" https://challenges.cloudflare.com; connect-src 'self' "+origin+"; worker-src 'self' blob:; img-src 'self' data: https://img.clerk.com; style-src 'self' 'unsafe-inline'; frame-src "+origin+" https://challenges.cloudflare.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
			}
			w.Header().Set("X-Frame-Options", "DENY")
			r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
			start := time.Now()
			out := middleware.NewWrapResponseWriter(w, r.ProtoMajor)
			next.ServeHTTP(out, r)
			log.Info("request", "request_id", requestID, "method", r.Method, "status", out.Status(), "duration", time.Since(start))
		})
	}, func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			defer func() {
				if value := recover(); value != nil {
					if value == http.ErrAbortHandler {
						panic(value)
					}
					log.Error("request panic")
					problem(w, http.StatusInternalServerError)
				}
			}()
			next.ServeHTTP(w, r)
		})
	})
	router.Get("/health/live", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	router.Get("/health/ready", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		if ready(ctx) != nil {
			problem(w, http.StatusServiceUnavailable)
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	router.Get("/api/v1/version", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"version": version.Release})
	})
	if len(authService) != 0 && authService[0] != nil {
		s := authService[0]
		router.Get("/api/v1/auth/providers", s.Available)
		router.Post("/api/v1/auth/email/request", s.RequestLink)
		router.Post("/api/v1/auth/email/verify", s.VerifyLink)
		router.Post("/api/v1/auth/clerk/exchange", s.ClerkExchange)
		router.Get("/api/v1/auth/session", s.Session)
		router.Post("/api/v1/auth/logout", s.Logout)
	}
	router.MethodNotAllowed(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Allow", "GET")
		problem(w, http.StatusMethodNotAllowed)
	})
	router.NotFound(func(w http.ResponseWriter, r *http.Request) {
		if assets == nil || reserved(r.URL.Path) || (r.Method != http.MethodGet && r.Method != http.MethodHead) {
			problem(w, http.StatusNotFound)
			return
		}
		serveFrontend(w, r, assets)
	})
	return router
}

func reserved(path string) bool {
	return path == "/api" || strings.HasPrefix(path, "/api/") || path == "/health" || strings.HasPrefix(path, "/health/")
}

func serveFrontend(w http.ResponseWriter, r *http.Request, assets fs.FS) {
	name := strings.TrimPrefix(r.URL.Path, "/")
	if file, err := fs.Stat(assets, name); err == nil && !file.IsDir() && name != "index.html" {
		http.ServeFileFS(w, r, assets, name)
		return
	}
	if r.URL.Path == "/index.html" {
		http.Redirect(w, r, "/", http.StatusMovedPermanently)
		return
	}
	if r.URL.Path != "/" && (!strings.Contains(r.Header.Get("Accept"), "text/html") || strings.HasPrefix(name, "assets/")) {
		problem(w, http.StatusNotFound)
		return
	}
	index, err := fs.ReadFile(assets, "index.html")
	if err != nil {
		problem(w, http.StatusServiceUnavailable)
		return
	}
	if r.URL.Path != "/" {
		// Sign-in, the app and unknown paths share the landing page's HTML.
		w.Header().Set("X-Robots-Tag", "noindex")
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	if r.Method != http.MethodHead {
		_, _ = w.Write(index)
	}
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func problem(w http.ResponseWriter, status int) {
	w.Header().Set("Content-Type", "application/problem+json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(struct {
		Type   string `json:"type"`
		Title  string `json:"title"`
		Status int    `json:"status"`
	}{"about:blank", http.StatusText(status), status})
}
