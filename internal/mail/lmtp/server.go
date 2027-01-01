// Package lmtp implements a private, single-recipient LMTP ingestion endpoint.
package lmtp

import (
	"bufio"
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net"
	"net/mail"
	"strings"
	"time"

	"github.com/HetulMistry/Mailonym/internal/storage/filesystem"
	"github.com/jackc/pgx/v5/pgxpool"
)

const maxMessage = 10 << 20

type Server struct {
	Store     *filesystem.Store
	DB        *pgxpool.Pool
	Recipient string // Exact, operator-approved test recipient; no wildcard routing.
}

func (s *Server) Serve(ctx context.Context, listener net.Listener) error {
	go func() { <-ctx.Done(); _ = listener.Close() }()
	slots := make(chan struct{}, 32)
	for {
		conn, err := listener.Accept()
		if err != nil {
			if ctx.Err() != nil {
				return nil
			}
			return err
		}
		select {
		case slots <- struct{}{}:
			go func() { defer func() { <-slots }(); s.handle(ctx, conn) }()
		default:
			_ = conn.Close()
		}
	}
}

func (s *Server) handle(ctx context.Context, conn net.Conn) {
	defer conn.Close()
	_ = conn.SetDeadline(time.Now().Add(2 * time.Minute))
	r := bufio.NewReader(conn)
	w := bufio.NewWriter(conn)
	reply := func(code int, message string) bool {
		_, err := fmt.Fprintf(w, "%d %s\r\n", code, message)
		if err != nil {
			return false
		}
		return w.Flush() == nil
	}
	if !reply(220, "mailonym LMTP ready") {
		return
	}
	var sender, recipient string
	hasSender := false
	greeted := false
	for {
		lineBytes, err := r.ReadSlice('\n')
		line := string(lineBytes)
		if err != nil || len(line) > 2048 || !strings.HasSuffix(line, "\r\n") {
			return
		}
		line = strings.TrimSuffix(line, "\r\n")
		upper := strings.ToUpper(line)
		switch {
		case strings.HasPrefix(upper, "LHLO "):
			greeted = true
			sender, recipient, hasSender = "", "", false
			if !reply(250, "mailonym") {
				return
			}
		case upper == "NOOP":
			if !reply(250, "OK") {
				return
			}
		case upper == "RSET":
			sender, recipient, hasSender = "", "", false
			if !reply(250, "OK") {
				return
			}
		case upper == "QUIT":
			reply(221, "Bye")
			return
		case strings.HasPrefix(upper, "MAIL FROM:"):
			address, ok := addressPart(line[len("MAIL FROM:"):], true)
			if !greeted || !ok {
				if !reply(503, "Invalid transaction") {
					return
				}
				continue
			}
			sender, recipient, hasSender = address, "", true
			if !reply(250, "OK") {
				return
			}
		case strings.HasPrefix(upper, "RCPT TO:"):
			address, ok := addressPart(line[len("RCPT TO:"):], false)
			if !hasSender || recipient != "" || !ok || !strings.EqualFold(address, s.Recipient) {
				if !reply(550, "Recipient unavailable") {
					return
				}
				continue
			}
			recipient = address
			if !reply(250, "OK") {
				return
			}
		case upper == "DATA":
			if recipient == "" {
				if !reply(503, "Recipient required") {
					return
				}
				continue
			}
			if !reply(354, "End with <CRLF>.<CRLF>") {
				return
			}
			key, size, err := s.receive(ctx, r)
			if err != nil {
				// The stream may be desynchronized after a limit or read failure.
				reply(451, "Delivery temporarily unavailable")
				return
			}
			var id [16]byte
			if _, err = rand.Read(id[:]); err == nil {
				dbCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
				tx, beginErr := s.DB.Begin(dbCtx)
				if beginErr != nil {
					err = beginErr
				} else {
					messageID := uuid(id)
					_, err = tx.Exec(dbCtx, `INSERT INTO inbound_messages (id, envelope_sender, envelope_recipient, object_key, size_bytes) VALUES ($1,$2,$3,$4,$5)`, messageID, sender, recipient, key, size)
					if err == nil {
						_, err = tx.Exec(dbCtx, `INSERT INTO inbound_processing_jobs (message_id) VALUES ($1)`, messageID)
					}
					if err == nil {
						err = tx.Commit(dbCtx)
					} else {
						_ = tx.Rollback(dbCtx)
					}
				}
				cancel()
			}
			if err != nil {
				reply(451, "Delivery temporarily unavailable")
				return
			}
			sender, recipient, hasSender = "", "", false
			if !reply(250, "Message accepted") {
				return
			}
		default:
			if !reply(500, "Command unsupported") {
				return
			}
		}
	}
}

func addressPart(raw string, allowNull bool) (string, bool) {
	if !strings.HasPrefix(raw, "<") {
		return "", false
	}
	end := strings.IndexByte(raw, '>')
	if end < 0 || strings.TrimSpace(raw[end+1:]) != "" {
		return "", false
	}
	value := raw[1:end]
	if value == "" {
		return value, allowNull
	}
	parsed, err := mail.ParseAddress(value)
	return value, err == nil && parsed.Address == value && !strings.ContainsAny(value, "\r\n")
}

func (s *Server) receive(ctx context.Context, r *bufio.Reader) (string, int64, error) {
	var random [32]byte
	if _, err := rand.Read(random[:]); err != nil {
		return "", 0, err
	}
	key := hex.EncodeToString(random[:])
	reader := &dataReader{r: r}
	err := s.Store.Write(ctx, key, reader)
	if err != nil {
		return "", 0, err
	}
	if !reader.done {
		return "", 0, errors.New("incomplete message")
	}
	return key, reader.n, nil
}

type dataReader struct {
	r    *bufio.Reader
	n    int64
	done bool
}

func (d *dataReader) Read(p []byte) (int, error) {
	if d.done {
		return 0, io.EOF
	}
	line, err := d.r.ReadSlice('\n')
	if err != nil {
		return 0, err
	}
	if !strings.HasSuffix(string(line), "\r\n") {
		return 0, errors.New("invalid DATA line")
	}
	if string(line) == ".\r\n" {
		d.done = true
		return 0, io.EOF
	}
	if len(line) > 0 && line[0] == '.' {
		line = line[1:]
	}
	if len(line) > len(p) {
		return 0, errors.New("DATA line too long")
	}
	if d.n+int64(len(line)) > maxMessage {
		return 0, errors.New("message too large")
	}
	copy(p, line)
	d.n += int64(len(line))
	return len(line), nil
}

func uuid(b [16]byte) string {
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	h := hex.EncodeToString(b[:])
	return h[:8] + "-" + h[8:12] + "-" + h[12:16] + "-" + h[16:20] + "-" + h[20:]
}
