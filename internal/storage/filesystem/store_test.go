package filesystem

import (
	"context"
	"errors"
	"io"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestWriteAndReplace(t *testing.T) {
	root := t.TempDir()
	store, err := Open(root)
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()

	key := strings.Repeat("a", 64)
	for _, content := range []string{"original", "replacement"} {
		if err := store.Write(context.Background(), key, strings.NewReader(content)); err != nil {
			t.Fatal(err)
		}
		object, err := store.Read(key)
		if err != nil {
			t.Fatal(err)
		}
		bytes, err := io.ReadAll(object)
		object.Close()
		if err != nil || string(bytes) != content {
			t.Fatalf("read = %q, error = %v", bytes, err)
		}
	}

	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	if err := store.Write(ctx, key, strings.NewReader("canceled")); !errors.Is(err, context.Canceled) {
		t.Fatalf("write after cancel: %v", err)
	}
	source := io.MultiReader(strings.NewReader("partial"), failedReader{})
	if err := store.Write(context.Background(), key, source); err == nil {
		t.Fatal("expected source failure")
	}
	data, err := os.ReadFile(filepath.Join(root, key))
	if err != nil || string(data) != "replacement" {
		t.Fatalf("failed write changed object: %q, %v", data, err)
	}
}

func TestRejectsUnsafeKeys(t *testing.T) {
	store, err := Open(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	defer store.Close()
	for _, key := range []string{"", "../outside", "/outside", `C:\outside`} {
		if err := store.Write(context.Background(), key, strings.NewReader("x")); err == nil {
			t.Errorf("accepted write key %q", key)
		}
		if object, err := store.Read(key); err == nil {
			object.Close()
			t.Errorf("accepted read key %q", key)
		}
	}
}

type failedReader struct{}

func (failedReader) Read([]byte) (int, error) { return 0, io.ErrUnexpectedEOF }
