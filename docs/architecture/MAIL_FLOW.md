# Planned mail flow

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

Require size and attachment limits, scoped recipients, durable acknowledgement, deduplication, and bounded parsing. Future forwarding must cover SPF, DKIM, DMARC, ARC, SRS, bounce handling, loop prevention and deliverability measurements. Preserve enough envelope metadata to distinguish an authenticated route from untrusted message headers. Route development output only to the loopback-published Mailpit capture service. Email sending and receiving are future work.
