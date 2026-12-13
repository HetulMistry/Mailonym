//go:build integration

package integration

import (
	"context"
	"io"
	"os"
	"testing"
	"time"

	"github.com/HetulMistry/Mailonym/internal/database"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/riverqueue/river"
	"github.com/riverqueue/river/riverdriver/riverpgxv5"
)

type probeArgs struct{}

func (probeArgs) Kind() string { return "mailonym_integration_probe" }

type probeWorker struct {
	river.WorkerDefaults[probeArgs]
}

func (*probeWorker) Work(context.Context, *river.Job[probeArgs]) error { return nil }

func TestMigrationsAndQueue(t *testing.T) {
	url := os.Getenv("MAILONYM_TEST_DATABASE_URL")
	if url == "" {
		t.Fatal("set MAILONYM_TEST_DATABASE_URL to a disposable database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 45*time.Second)
	defer cancel()
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal("cannot initialize test database pool")
	}
	defer pool.Close()

	for range 2 {
		if err := database.Migrate(ctx, pool, "up", io.Discard); err != nil {
			t.Fatal(err)
		}
	}
	if err := database.Migrate(ctx, pool, "status", io.Discard); err != nil {
		t.Fatal(err)
	}
	var revision string
	if err := pool.QueryRow(ctx, "SELECT value FROM instance_metadata WHERE key = $1", "schema_revision").Scan(&revision); err != nil || revision != "1" {
		t.Fatalf("schema revision = %q, error = %v", revision, err)
	}

	workers := river.NewWorkers()
	river.AddWorker(workers, &probeWorker{})
	client, err := river.NewClient(riverpgxv5.New(pool), &river.Config{
		Queues:  map[string]river.QueueConfig{river.QueueDefault: {MaxWorkers: 1}},
		Workers: workers,
	})
	if err != nil {
		t.Fatal(err)
	}
	if err := client.Start(ctx); err != nil {
		t.Fatal(err)
	}
	defer func() {
		stop, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := client.Stop(stop); err != nil {
			t.Error(err)
		}
	}()
	queued, err := client.Insert(ctx, probeArgs{}, nil)
	if err != nil {
		t.Fatal(err)
	}
	ticker := time.NewTicker(100 * time.Millisecond)
	defer ticker.Stop()
	for {
		job, err := client.JobGet(ctx, queued.Job.ID)
		if err != nil {
			t.Fatal(err)
		}
		if job.State == "completed" {
			return
		}
		select {
		case <-ctx.Done():
			t.Fatalf("probe did not complete, last state %s", job.State)
		case <-ticker.C:
		}
	}
}
