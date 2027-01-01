# System design

## Planned Rust and WebAssembly architecture

The [first complete release](../../ROADMAP.md) combines hosted mailboxes on free custom domains with connected email accounts. [ADR-023](../decisions/ADR-023.md) proposes the runtime transition and [ADR-024](../decisions/ADR-024.md) defines the mailbox model.

| Boundary | Planned responsibility |
| --- | --- |
| Rust compiled to WebAssembly | Manage inbox state, account switching, draft editing and search expressions in the browser. The existing UI renders the results. |
| Native Rust application | Serve the same-origin API and web bundle, authorize every mailbox operation, verify domains, process mail and synchronize connected accounts. |
| PostgreSQL and private storage | Persist workspace membership, domain claims, identities, messages, drafts, sync checkpoints and transactional jobs. Store raw mail and attachments under opaque keys. |
| Postfix and external providers | Postfix owns SMTP transport and hands hosted mail to private LMTP. Native workers synchronize existing mailboxes over IMAP. See [mail flow](MAIL_FLOW.md). |

## Current Go implementation

Mailonym is a modular Go monolith with one process for the current HTTP mode. PostgreSQL stores structured data and River job state. The local filesystem stores raw messages and attachments in the future mail flow. React and Vite produce a single static frontend bundle, served same-origin by the production binary.

```mermaid
flowchart TD
  Browser["Web client"] --> HTTP["Mailonym HTTP"]
  HTTP --> DB["PostgreSQL"]
  HTTP --> FS["Local filesystem"]
  DB --> Jobs["River job queue"]
  Vite["Vite production build"] --> HTTP
```

The workspace loads a small Rust module from the same-origin JavaScript bundle. It computes folder membership from three flags without a heap, a stack in linear memory or a second copy of the mailbox. The UI computes unread counts and the active list in one pass. If Wasm compilation is blocked, equivalent browser logic keeps the inbox available. Neither path authorizes access.

## Foundation and boundaries

- `cmd/mailonym` dispatches `serve`, `version`, `doctor` and `migrate`. Potential worker, mail, backup, restore, admin and config modes share this binary once their modules exist.
- `internal/app` owns lifecycle and dependency wiring. `internal/api` owns HTTP routing and RFC 9457 problem responses. Unmatched API and health routes stay outside SPA fallback.
- `internal/config` validates supported settings and keeps the database URL out of configuration errors. `internal/version` exposes build metadata in the CLI. Public version replies include only the release identifier.
- `internal/database` embeds application migrations and uses Goose and River migrations explicitly. PostgreSQL access uses pgx. sqlc is configured against the migration tree and query directory.
- `internal/storage/filesystem` accepts opaque lowercase hex keys and uses a root-confined filesystem handle. Writes use private temp files and synchronize data before the final rename. The service account must own the storage location. Deployment must verify host ACLs on Windows and provide private mounts on Linux. On Windows, a handle-relative rename that reports an invalid handle falls back to same-directory rename after checking the root identity. Keep the storage path and its parents under operator control.
- `web` owns the landing page, client routing and testing. The alias demo uses local React state. The login and session screens call same-origin authentication endpoints. A Go build tag selects the embedded bundle. Vite proxies local API requests during development.
- No job workers start during HTTP serving. The integration test owns its disposable queue probe.

## Planned modules

Account, session and workspace modules own authentication and authorization. Identity, domain and mailbox modules own address resolution and verification. Routing, privacy, retention and mail workers consume durable messages. Inbox and notification modules receive processed results. Diagnostics, administration, audit and backup own operational responsibilities. API keys and webhooks are developer-platform modules. Browser, mobile and SDK packages activate only after their contracts have consumers.

Future application entities include users, sessions, workspaces, workspace memberships, domains, verifications, identities, identity tombstones, mailboxes, messages, recipients, inbox items, attachments, contacts, routes, retention policies, delivery attempts, security events, notifications, API keys, webhooks and audit logs. Every tenant-owned query must enforce workspace ownership. Use constraints and explicit transactions for business invariants.

The first Phase 2 account slice stores users, single-use magic link hashes, provider identities and opaque session hashes in PostgreSQL. Google via Clerk is optional; [ADR-022](../decisions/ADR-022.md) describes the verified handoff into local sessions. A browser development preview has no server authorization. The current workspace contains fixture content and must not serve private data until membership authorization exists. [ADR-021](../decisions/ADR-021.md) proposes the passwordless sign-in policy.

## Storage and async work

Future ingestion must sync the object and directory metadata as supported by the deployment filesystem before acknowledging LMTP. Then persist message metadata, recipient associations and the job transactionally. Design reconciliation for orphaned filesystem objects and job retries. Use bounded worker concurrency, backoff, explicit permanent failures and cancellation. A future S3-compatible adapter must satisfy streaming, key confinement, atomic visibility and documented acknowledgement durability. Local filesystem remains the default.

## Deployment and licensing

[Deployment profiles](../deployment/SELF_HOSTING.md) define local and planned deployment. [ADRs](../decisions/README.md) record accepted choices, planned modules and license approval status.
