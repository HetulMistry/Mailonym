package filesystem

import (
	"errors"
	"os"
	"path/filepath"
	"syscall"
)

const errorInvalidHandle syscall.Errno = 6

func publish(root *os.Root, temporary, key string) error {
	err := root.Rename(temporary, key)
	if !errors.Is(err, errorInvalidHandle) {
		return err
	}
	// Some Windows environments reject handle-relative renames. Both names
	// are single segments and the operator must control the storage path.
	opened, openedErr := root.Stat(".")
	current, currentErr := os.Stat(root.Name())
	if openedErr != nil || currentErr != nil || !os.SameFile(opened, current) {
		return err
	}
	return os.Rename(filepath.Join(root.Name(), temporary), filepath.Join(root.Name(), key))
}
