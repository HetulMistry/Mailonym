# Roadmap

The first complete release is a **free, self-hosted email client** for both Mailonym-hosted mailboxes on custom domains and existing email accounts. One inbox supports both alongside aliases, forwarding and privacy controls. All features are free, with no paid tiers or per-domain unlocks.

## Current progress

Phase 0 is complete in Go and React. Phase 1 has loopback LMTP ingestion for one test recipient and a pending job record. Phase 2 has passwordless sign-in, optional Google sign-in and local sessions. The dashboard uses fixtures. Workspace authorization, live mailboxes, custom domains, connected accounts and the Rust/WebAssembly transition are all planned.

## First complete client release

| Phase | Planned work | Completion check |
| --- | --- | --- |
| 0R · Rust transition | Move the application to native Rust and the browser's client logic to Rust compiled to WebAssembly (Wasm). Preserve the existing contracts and data. | Verify CLI, API, sign-in, storage and LMTP parity, a browser Wasm build, upgrade and rollback on fixtures. |
| 1 · Hosted mail | Finish Postfix recipient checks, private LMTP, durable storage, bounded MIME parsing and retryable jobs. | Recover from interrupted delivery without losing accepted mail or duplicating inbox items. |
| 2 · Access | Complete workspace membership, mailbox permissions, destination verification and session revocation. | Deny cross-workspace reads, downloads, edits and sends. |
| 3 · Free custom domains | Verify multiple domains, diagnose DNS, provision mailboxes, persistent and expiring aliases, reservations and optional catch-all. | Receive on two verified domains and block conflicting claims, retired addresses and unauthorized senders. |
| 4 · Existing accounts | Connect multiple IMAP accounts with authorized SMTP submission, OAuth where supported, initial import and incremental two-way sync. | Resume after interruption, reconcile folder and flag changes, and stop access on disconnect. |
| 5 · Unified inbox | Build the accessible Wasm client with account views, threads, search, folders, labels, stars, bulk actions, archive, spam, trash, safe previews, attachments and notifications. | Find and organize hosted and connected mail together while preserving the source account and permissions. |
| 6 · Compose and send | Add contacts, signatures, rich and plain text, autosaved drafts, attachments, Cc/Bcc, reply all, forward, sender selection, Outbox and Sent. | Send and reply through each account's authorized route. Recover drafts and show uncertain delivery without blindly resending. |
| 7 · Identity and forwarding | Add masked replies, reverse aliases, verified forwarding, SRS, ARC, bounce handling and loop prevention. | Reply without exposing the private destination and reject unauthorized relay attempts. |
| 8 · Protection | Add filters, tracker blocking, quarantine, MFA, passkeys and security alerts. | Exercise hostile messages, remote content restrictions and account recovery. |
| 9 · Identity lifecycle | Manage identity metadata, history, expiry, protection and recovery. | Restore access for the original owner while preserving reservations against reassignment. |
| 10 · Operations | Package self-hosting, diagnostics, portable import/export, backup and restore. | Restore mail, account mappings, domain claims, reservations and pending jobs on a clean instance. |
| 11 · Client release | Validate deliverability, accessibility, load, security and recovery across both mailbox types. | Pass the [release scenario](docs/product/OVERVIEW.md#first-release-scenario) without a paid feature or mandatory hosted service. |

## Further work

| Phase | Scope |
| --- | --- |
| 12 | Scoped API keys, SDKs, webhooks, CLI and authorized testing sandbox |
| 13 | Browser extension, mobile, password manager and optional MCP integrations |
| 14 | Organization roles, shared identities, governance and audit |
| 15 | Repeat deliverability, load, recovery and security qualification for expanded deployments |

### Client memory and Rust migration

Continue moving inbox state, search and draft handling to Rust compiled to WebAssembly. Prioritize reducing actual RAM usage. Avoid keeping duplicate message data in JavaScript and Wasm.

Benchmark each migration against the previous production build using the same browser, machine and 100,000 synthetic messages across multiple accounts. Record peak and steady-state resident RAM for the browser process tree, with an idle baseline, during inbox load, scrolling, search, account switching and message opening. Repeat the flow and check how much memory remains after closing messages and returning to idle. Report JavaScript heap, Wasm memory and download size separately.

The [system design](docs/architecture/SYSTEM_DESIGN.md) and proposed [Rust transition](docs/decisions/ADR-023.md) describe the target. Update OpenAPI, migrations, deployment instructions and tests as each capability is implemented.
