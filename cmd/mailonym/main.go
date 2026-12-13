package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/HetulMistry/Mailonym/internal/app"
	"github.com/HetulMistry/Mailonym/internal/config"
	"github.com/HetulMistry/Mailonym/internal/database"
	"github.com/HetulMistry/Mailonym/internal/storage/filesystem"
	"github.com/HetulMistry/Mailonym/internal/version"
	"github.com/jackc/pgx/v5/pgxpool"
)

const usage = "usage: mailonym <serve | version | doctor | migrate> [-config path] [up | status]"

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx, os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run(ctx context.Context, args []string) error {
	if len(args) == 0 {
		return errors.New(usage)
	}
	command := args[0]
	if command == "help" || command == "-h" || command == "--help" {
		fmt.Println(usage)
		return nil
	}
	if command == "version" && len(args) == 1 {
		return json.NewEncoder(os.Stdout).Encode(version.Current())
	}
	if command != "serve" && command != "doctor" && command != "migrate" {
		return errors.New(usage)
	}
	flags := flag.NewFlagSet(command, flag.ContinueOnError)
	path := flags.String("config", "", "YAML configuration file")
	if err := flags.Parse(args[1:]); err != nil {
		return err
	}
	if command == "migrate" {
		if flags.NArg() != 1 || (flags.Arg(0) != "up" && flags.Arg(0) != "status") {
			return errors.New("usage: mailonym migrate [-config path] <up | status>")
		}
	} else if flags.NArg() != 0 {
		return errors.New(usage)
	}
	cfg, err := config.Load(*path)
	if err != nil {
		return err
	}
	pool, err := pgxpool.New(ctx, cfg.DatabaseURL)
	if err != nil {
		return errors.New("could not initialize PostgreSQL pool")
	}
	defer pool.Close()

	switch command {
	case "serve":
		return app.Serve(ctx, cfg, pool)
	case "doctor":
		return doctor(ctx, cfg, pool)
	default:
		ctx, cancel := context.WithTimeout(ctx, 2*time.Minute)
		defer cancel()
		if err := database.Migrate(ctx, pool, flags.Arg(0), os.Stdout); err != nil {
			return errors.New("database migration command failed; check connectivity, role permissions and migration state")
		}
		return nil
	}
}

func doctor(ctx context.Context, cfg config.Config, pool *pgxpool.Pool) error {
	fmt.Println("Configuration: valid")
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	dbErr := pool.Ping(ctx)
	if dbErr == nil {
		fmt.Println("PostgreSQL: reachable")
	} else {
		fmt.Println("PostgreSQL: unavailable")
	}
	store, storageErr := filesystem.Open(cfg.StoragePath)
	if storageErr == nil {
		defer store.Close()
		storageErr = store.CheckWritable()
	}
	if storageErr == nil {
		fmt.Println("Local storage: present and writable")
	} else {
		fmt.Println("Local storage: missing or unwritable")
	}
	fmt.Println("DNS, SMTP and deliverability diagnostics: unavailable in Phase 0")
	if dbErr != nil || storageErr != nil {
		return errors.New("one or more dependency checks failed")
	}
	return nil
}
