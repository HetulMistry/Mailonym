# Mail flow

The first Phase 1 slice adds `mailonym mail`, a loopback-only LMTP listener for one operator-configured test recipient. Set `MAILONYM_LMTP_PORT` and `MAILONYM_LMTP_RECIPIENT`, migrate the database, then run the command alongside the HTTP server. It rejects other envelope recipients, limits raw messages to 10 MiB, stores raw bytes, and commits metadata plus a pending processing record before acknowledging delivery. Do not expose the listener publicly. Postfix integration, processing workers, MIME parsing, duplicate suppression, orphan reconciliation and an authenticated inbox remain to be implemented. A database failure after object publication can leave an orphan; retain it for reconciliation.

Phase 1 starts on a private test network. Postfix will own SMTP and the durable spool. Postfix must validate SMTP envelope recipients before queueing and use a private LMTP connection to Mailonym. Rspamd is planned for filtering and PostSRSd for later forwarding.

```mermaid
flowchart TD
  Postfix["Postfix validates and queues"] --> LMTP["Private LMTP delivery"]
  LMTP --> Store["Durable raw storage"]
  Store --> DB["Metadata and job transaction"]
  DB --> Process["Processing worker"]
  Process --> Ready["Inbox or forwarding"]
  Process --> Quarantine["Quarantine"]
```

Require size and attachment limits, scoped recipients, durable acknowledgement, deduplication, and bounded parsing. Future forwarding must cover SPF, DKIM, DMARC, ARC, SRS, bounce handling, loop prevention and deliverability measurements. Preserve enough envelope metadata to distinguish an authenticated route from untrusted message headers. Route development output only to the loopback-published Mailpit capture service.

## Planned client flows

- **Custom domains.** Require a workspace-specific DNS TXT challenge and an exclusive domain claim. Diagnose MX, SPF, DKIM and DMARC separately. Recheck ownership and suspend routing and sending on confirmed loss of control. Resolve SMTP envelope recipients against active mailboxes and aliases. Reject reserved addresses before considering an optional catch-all.
- **Connected accounts.** Native Rust workers sync IMAP folders, messages and flags with bounded batches. Advance checkpoints after durable writes, reconcile remote changes on reconnect and stop jobs on revocation. Keep credentials encrypted on the server and restrict outbound connections to approved mail destinations.
- **Sending.** The server checks membership, sender rights, attachment access and the selected account before queueing and again before submission. Postfix delivers hosted mail or uses the connected account's authorized upstream relay. Record submission outcomes, reconcile Sent copies and flag ambiguous handoffs for review before retrying.
