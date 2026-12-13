//go:build !windows

package filesystem

import "os"

func publish(root *os.Root, temporary, key string) error {
	return root.Rename(temporary, key)
}
