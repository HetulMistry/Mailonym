package app

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net"
	"net/http"
	"os"
	"time"

	"github.com/HetulMistry/Mailonym/internal/api"
	"github.com/HetulMistry/Mailonym/internal/auth"
	"github.com/HetulMistry/Mailonym/internal/config"
	"github.com/HetulMistry/Mailonym/internal/storage/filesystem"
	"github.com/HetulMistry/Mailonym/internal/version"
	"github.com/HetulMistry/Mailonym/web"
	"github.com/jackc/pgx/v5/pgxpool"
)

func Serve(ctx context.Context, cfg config.Config, pool *pgxpool.Pool) error {
	options := &slog.HandlerOptions{Level: cfg.Level()}
	var handler slog.Handler = slog.NewJSONHandler(os.Stderr, options)
	if cfg.LogFormat == "text" {
		handler = slog.NewTextHandler(os.Stderr, options)
	}
	log := slog.New(handler)
	if err := os.MkdirAll(cfg.StoragePath, 0o700); err != nil {
		return fmt.Errorf("prepare storage: %w", err)
	}
	store, err := filesystem.Open(cfg.StoragePath)
	if err != nil {
		return fmt.Errorf("open storage: %w", err)
	}
	defer store.Close()

	readiness := func(ctx context.Context) error {
		if err := pool.Ping(ctx); err != nil {
			return errors.New("database unavailable")
		}
		if err := store.CheckWritable(); err != nil {
			return errors.New("storage unavailable")
		}
		return nil
	}
	checkCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	err = readiness(checkCtx)
	cancel()
	if err != nil {
		log.Warn("starting with unavailable dependency", "check", err.Error())
	}

	listener, err := net.Listen("tcp", cfg.Address())
	if err != nil {
		return err
	}
	server := &http.Server{
		Handler:           api.Router(log, readiness, web.Assets(), &auth.Service{DB: pool, Config: cfg}),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
		ErrorLog:          slog.NewLogLogger(handler, slog.LevelWarn),
	}
	log.Info("HTTP server listening", "address", listener.Addr().String(), "version", version.Release)
	done := make(chan error, 1)
	go func() { done <- server.Serve(listener) }()

	select {
	case err := <-done:
		return err
	case <-ctx.Done():
		log.Info("HTTP server shutting down")
	}
	shutdown, stop := context.WithTimeout(context.Background(), 10*time.Second)
	defer stop()
	if err := server.Shutdown(shutdown); err != nil {
		_ = server.Close()
		return err
	}
	return nil
}
