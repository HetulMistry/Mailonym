package config

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestLoad(t *testing.T) {
	t.Setenv("MAILONYM_CONFIG", "")
	t.Setenv("MAILONYM_DATABASE_URL_FILE", "")
	t.Setenv("MAILONYM_DATABASE_URL", "postgres://mailonym:development@localhost/mailonym")
	path := filepath.Join(t.TempDir(), "mailonym.yaml")
	if err := os.WriteFile(path, []byte("server_port: 8081\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	cfg, err := Load(path)
	if err != nil || cfg.ServerPort != 8081 {
		t.Fatalf("YAML port = %d, error = %v", cfg.ServerPort, err)
	}

	for _, test := range []struct {
		input string
		valid bool
	}{
		{"8082", true},
		{"70000", false},
		{"", false},
	} {
		t.Run(test.input, func(t *testing.T) {
			t.Setenv("MAILONYM_SERVER_PORT", test.input)
			cfg, err := Load(path)
			if (err == nil) != test.valid {
				t.Fatalf("valid = %v, error = %v", test.valid, err)
			}
			if test.valid && cfg.ServerPort != 8082 {
				t.Fatalf("environment port = %d", cfg.ServerPort)
			}
		})
	}
}

func TestInvalidURLDoesNotLeakCredentials(t *testing.T) {
	t.Setenv("MAILONYM_CONFIG", "")
	t.Setenv("MAILONYM_DATABASE_URL_FILE", "")
	t.Setenv("MAILONYM_DATABASE_URL", "postgres://mailonym:secret-password@localhost:bad-port/mailonym")
	_, err := Load("")
	if err == nil || strings.Contains(err.Error(), "secret-password") {
		t.Fatal("expected a redacted validation error")
	}
}
