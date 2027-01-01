package config

import (
	"encoding/base64"
	"errors"
	"io"
	"log/slog"
	"net"
	"net/url"
	"os"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
	"go.yaml.in/yaml/v3"
)

type Config struct {
	ServerHost          string `yaml:"server_host"`
	ServerPort          int    `yaml:"server_port"`
	DatabaseURL         string `yaml:"-"`
	StoragePath         string `yaml:"storage_path"`
	LogLevel            string `yaml:"log_level"`
	LogFormat           string `yaml:"log_format"`
	LMTPRecipient       string `yaml:"lmtp_recipient"`
	LMTPPort            int    `yaml:"lmtp_port"`
	PublicURL           string `yaml:"public_url"`
	SMTPAddress         string `yaml:"smtp_address"`
	SMTPFrom            string `yaml:"smtp_from"`
	ClerkPublishableKey string `yaml:"-"`
	ClerkSecretKey      string `yaml:"-"`
}

func Load(path string) (Config, error) {
	cfg := Config{ServerHost: "127.0.0.1", ServerPort: 8080, StoragePath: "./data/mail", LogLevel: "info", LogFormat: "json"}
	if path == "" {
		path = os.Getenv("MAILONYM_CONFIG")
	}
	if path != "" {
		file, err := os.Open(path)
		if err != nil {
			return Config{}, errors.New("cannot open configuration file")
		}
		defer file.Close()
		decoder := yaml.NewDecoder(file)
		decoder.KnownFields(true)
		if err := decoder.Decode(&cfg); err != nil {
			return Config{}, errors.New("invalid YAML configuration or unknown setting")
		}
		if err := decoder.Decode(new(any)); err != io.EOF {
			return Config{}, errors.New("configuration must contain exactly one YAML document")
		}
	}
	for name, target := range map[string]*string{
		"SERVER_HOST": &cfg.ServerHost, "STORAGE_PATH": &cfg.StoragePath,
		"LOG_LEVEL": &cfg.LogLevel, "LOG_FORMAT": &cfg.LogFormat,
		"LMTP_RECIPIENT": &cfg.LMTPRecipient,
		"PUBLIC_URL":     &cfg.PublicURL, "SMTP_ADDRESS": &cfg.SMTPAddress, "SMTP_FROM": &cfg.SMTPFrom,
	} {
		if value, found := os.LookupEnv("MAILONYM_" + name); found {
			*target = value
		}
	}
	if value, found := os.LookupEnv("MAILONYM_SERVER_PORT"); found {
		port, err := strconv.Atoi(value)
		if err != nil {
			return Config{}, errors.New("MAILONYM_SERVER_PORT must be an integer")
		}
		cfg.ServerPort = port
	}
	if value, found := os.LookupEnv("MAILONYM_LMTP_PORT"); found {
		port, err := strconv.Atoi(value)
		if err != nil {
			return Config{}, errors.New("MAILONYM_LMTP_PORT must be an integer")
		}
		cfg.LMTPPort = port
	}
	cfg.DatabaseURL = os.Getenv("MAILONYM_DATABASE_URL")
	cfg.ClerkPublishableKey = os.Getenv("MAILONYM_CLERK_PUBLISHABLE_KEY")
	cfg.ClerkSecretKey = os.Getenv("MAILONYM_CLERK_SECRET_KEY")
	if path := os.Getenv("MAILONYM_DATABASE_URL_FILE"); path != "" {
		if _, found := os.LookupEnv("MAILONYM_DATABASE_URL"); found {
			return Config{}, errors.New("set only one database URL source")
		}
		url, err := os.ReadFile(path)
		if err != nil {
			return Config{}, errors.New("cannot read database URL secret file")
		}
		cfg.DatabaseURL = strings.TrimSpace(string(url))
	}
	return cfg, cfg.validate()
}

func (cfg Config) Address() string {
	return net.JoinHostPort(cfg.ServerHost, strconv.Itoa(cfg.ServerPort))
}

func (cfg Config) LMTPAddress() string {
	return net.JoinHostPort("127.0.0.1", strconv.Itoa(cfg.LMTPPort))
}

func (cfg Config) Level() slog.Level {
	var level slog.Level
	_ = level.UnmarshalText([]byte(cfg.LogLevel))
	return level
}

func (cfg Config) validate() error {
	if net.ParseIP(cfg.ServerHost) == nil || cfg.ServerPort < 1 || cfg.ServerPort > 65535 {
		return errors.New("server host must be an IP address and port must be between 1 and 65535")
	}
	if strings.TrimSpace(cfg.StoragePath) == "" {
		return errors.New("storage path is required")
	}
	if cfg.LMTPPort < 0 || cfg.LMTPPort > 65535 || (cfg.LMTPPort != 0 && (cfg.LMTPRecipient == "" || strings.ContainsAny(cfg.LMTPRecipient, " <>\r\n") || !strings.Contains(cfg.LMTPRecipient, "@"))) {
		return errors.New("LMTP requires a valid private port and exact recipient")
	}
	if (cfg.ClerkPublishableKey == "") != (cfg.ClerkSecretKey == "") {
		return errors.New("configure both Clerk publishable and secret keys")
	}
	if cfg.ClerkPublishableKey != "" && cfg.ClerkIssuer() == "" {
		return errors.New("invalid Clerk publishable key")
	}
	if cfg.PublicURL != "" && !strings.HasPrefix(cfg.PublicURL, "https://") && !strings.HasPrefix(cfg.PublicURL, "http://127.0.0.1:") && !strings.HasPrefix(cfg.PublicURL, "http://localhost:") {
		return errors.New("public URL requires HTTPS outside localhost")
	}
	if (cfg.SMTPAddress != "" || cfg.ClerkPublishableKey != "") && cfg.PublicURL == "" {
		return errors.New("public URL required for authentication")
	}
	if cfg.SMTPAddress != "" && (cfg.SMTPFrom == "" || strings.ContainsAny(cfg.SMTPFrom, "\r\n")) {
		return errors.New("SMTP sender required")
	}
	var level slog.Level
	if level.UnmarshalText([]byte(cfg.LogLevel)) != nil || (cfg.LogFormat != "json" && cfg.LogFormat != "text") {
		return errors.New("invalid log level or format")
	}
	if !strings.HasPrefix(cfg.DatabaseURL, "postgres://") && !strings.HasPrefix(cfg.DatabaseURL, "postgresql://") {
		return errors.New("a PostgreSQL URL is required")
	}
	if _, err := pgxpool.ParseConfig(cfg.DatabaseURL); err != nil {
		return errors.New("invalid PostgreSQL URL")
	}
	return nil
}

// ClerkIssuer derives the fixed instance origin from the operator-provided key.
func (cfg Config) ClerkIssuer() string {
	parts := strings.Split(cfg.ClerkPublishableKey, "_")
	if len(parts) != 3 || parts[0] != "pk" || (parts[1] != "test" && parts[1] != "live") {
		return ""
	}
	data, err := base64.RawStdEncoding.DecodeString(strings.TrimRight(parts[2], "="))
	if err != nil || !strings.HasSuffix(string(data), "$") {
		return ""
	}
	host := strings.TrimSuffix(string(data), "$")
	u, err := url.Parse("https://" + host)
	if err != nil || u.Hostname() != host || !strings.Contains(host, ".") || strings.ContainsAny(host, " /;\\\r\n\t") || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return ""
	}
	return "https://" + host
}
