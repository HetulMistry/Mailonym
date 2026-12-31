package config

import (
	"encoding/base64"
	"testing"
)

func TestClerkIssuer(t *testing.T) {
	for _, host := range []string{"fixture.clerk.accounts.dev$", "evil.example/path$", "evil.example;script-src$", "evil.example?query$", "user@evil.example$", "evil.example:443$", "missing-marker"} {
		cfg := Config{ClerkPublishableKey: "pk_test_" + base64.RawStdEncoding.EncodeToString([]byte(host))}
		got := cfg.ClerkIssuer()
		if host == "fixture.clerk.accounts.dev$" {
			if got != "https://fixture.clerk.accounts.dev" {
				t.Fatal(got)
			}
		} else if got != "" {
			t.Fatalf("accepted %q", host)
		}
	}
}
