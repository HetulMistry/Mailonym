package database

import (
	"context"
	"embed"
	"fmt"
	"io"
	"io/fs"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"
	"github.com/pressly/goose/v3/lock"
	"github.com/riverqueue/river/riverdriver/riverpgxv5"
	"github.com/riverqueue/river/rivermigrate"
)

//go:embed migrations/*.sql
var migrations embed.FS

func Migrate(ctx context.Context, pool *pgxpool.Pool, command string, out io.Writer) error {
	migrationFiles, err := fs.Sub(migrations, "migrations")
	if err != nil {
		return err
	}
	db := stdlib.OpenDBFromPool(pool)
	defer db.Close()
	locker, err := lock.NewPostgresSessionLocker()
	if err != nil {
		return err
	}
	provider, err := goose.NewProvider(goose.DialectPostgres, db, migrationFiles, goose.WithSessionLocker(locker))
	if err != nil {
		return err
	}
	riverMigrations, err := rivermigrate.New(riverpgxv5.New(pool), nil)
	if err != nil {
		return err
	}
	switch command {
	case "status":
		status, err := provider.Status(ctx)
		if err != nil {
			return err
		}
		for _, entry := range status {
			fmt.Fprintf(out, "Application migration %d: %s\n", entry.Source.Version, entry.State)
		}
		applied, err := riverMigrations.ExistingVersions(ctx)
		if err != nil {
			return err
		}
		_, err = fmt.Fprintf(out, "River migrations applied: %d of %d\n", len(applied), len(riverMigrations.AllVersions()))
		return err
	case "up":
		applied, err := provider.Up(ctx)
		if err != nil {
			return err
		}
		if _, err := riverMigrations.Migrate(ctx, rivermigrate.DirectionUp, nil); err != nil {
			return err
		}
		_, err = fmt.Fprintf(out, "Applied %d application migrations and ensured River schema\n", len(applied))
		return err
	default:
		return fmt.Errorf("unsupported migration command %q", command)
	}
}
