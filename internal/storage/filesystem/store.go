package filesystem

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"io"
	"os"
	"path/filepath"
	"regexp"
)

var objectKey = regexp.MustCompile(`^[a-f0-9]{64}$`)

// Store keeps opaque-key objects in a directory controlled by the service account.
type Store struct {
	root *os.Root
}

func Open(path string) (*Store, error) {
	absolutePath, err := filepath.Abs(path)
	if err != nil {
		return nil, err
	}
	root, err := os.OpenRoot(absolutePath)
	if err != nil {
		return nil, err
	}
	return &Store{root: root}, nil
}

func (s *Store) Close() error { return s.root.Close() }

func (s *Store) Read(key string) (io.ReadCloser, error) {
	if !objectKey.MatchString(key) {
		return nil, errors.New("invalid object key")
	}
	return s.root.Open(key)
}

// Write publishes an object only after all bytes have been written and synced.
func (s *Store) Write(ctx context.Context, key string, src io.Reader) (writeErr error) {
	if !objectKey.MatchString(key) {
		return errors.New("invalid object key")
	}
	if err := ctx.Err(); err != nil {
		return err
	}
	file, name, err := s.temporary()
	if err != nil {
		return err
	}
	defer func() {
		if err := s.root.Remove(name); err != nil && !errors.Is(err, os.ErrNotExist) {
			writeErr = errors.Join(writeErr, err)
		}
	}()
	defer file.Close()
	if _, err := io.Copy(file, contextReader{ctx, src}); err != nil {
		return err
	}
	if err := file.Sync(); err != nil {
		return err
	}
	if err := file.Close(); err != nil {
		return err
	}
	if err := ctx.Err(); err != nil {
		return err
	}
	return publish(s.root, name, key)
}

func (s *Store) CheckWritable() error {
	file, name, err := s.temporary()
	if err != nil {
		return err
	}
	return errors.Join(file.Close(), s.root.Remove(name))
}

func (s *Store) temporary() (*os.File, string, error) {
	var random [16]byte
	rand.Read(random[:])
	name := ".tmp-" + hex.EncodeToString(random[:])
	file, err := s.root.OpenFile(name, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0o600)
	return file, name, err
}

type contextReader struct {
	ctx context.Context
	src io.Reader
}

func (r contextReader) Read(p []byte) (int, error) {
	if err := r.ctx.Err(); err != nil {
		return 0, err
	}
	return r.src.Read(p)
}
