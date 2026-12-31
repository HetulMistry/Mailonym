package lmtp

import (
	"bufio"
	"io"
	"strings"
	"testing"
)

func TestDataReader(t *testing.T) {
	reader := &dataReader{r: bufio.NewReader(strings.NewReader("From: test@example.com\r\n..escaped\r\n.\r\nNEXT"))}
	got, err := io.ReadAll(reader)
	if err != nil {
		t.Fatal(err)
	}
	if string(got) != "From: test@example.com\r\n.escaped\r\n" || !reader.done {
		t.Fatalf("unexpected DATA: %q", got)
	}
	if tail, _ := io.ReadAll(reader.r); string(tail) != "NEXT" {
		t.Fatalf("consumed next command: %q", tail)
	}
}

func TestDataReaderRejectsLongLine(t *testing.T) {
	reader := &dataReader{r: bufio.NewReader(strings.NewReader(strings.Repeat("x", 5000) + "\r\n.\r\n"))}
	if _, err := io.ReadAll(reader); err == nil {
		t.Fatal("accepted unbounded line")
	}
}

func TestRecipientAddress(t *testing.T) {
	for _, input := range []string{"<user@example.com> extra", "<display <user@example.com>>", "<user@example.com>\r\nRCPT TO:<other@example.com>"} {
		if _, ok := addressPart(input, false); ok {
			t.Fatalf("accepted %q", input)
		}
	}
	if address, ok := addressPart("<user@example.com>", false); !ok || address != "user@example.com" {
		t.Fatal("rejected valid envelope")
	}
	if _, ok := addressPart("<>", true); !ok {
		t.Fatal("rejected null return path")
	}
}
