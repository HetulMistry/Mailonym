//go:build !embed_web

package web

import "io/fs"

func Assets() fs.FS { return nil }
