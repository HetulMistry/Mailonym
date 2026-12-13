# Roadmap

| Phase | Scope |
| --- | --- |
| 0 | Engineering foundation, configuration, diagnostics, API contracts, database and local development UI |
| 1 | Local Postfix and private LMTP proof of concept, durable ingestion, MIME parsing and processing jobs |
| 2 | Accounts, sessions, workspace isolation and mailbox verification |
| 3 | Persistent and temporary identities, alias expiry, reservation and recipient resolution |
| 4 | Unified inbox, safe email rendering, attachments, search and updates |
| 5 | Owner-supplied design system and product frontend |
| 6 | Self-hosting setup, domain verification, DNS diagnostics and catch-all |
| 7 | Verified forwarding, SRS, ARC, retries, bounces and loop prevention |
| 8 | Filtering, tracker controls, quarantine, MFA, passkeys and alerts |
| 9 | Composition, dashboard replies, reverse aliases and outbound authorization |
| 10 | Identity metadata, protection, lifecycle history and recovery |
| 11 | Diagnostics, backup and restore, migration and export |
| 12 | Scoped API keys, SDKs, webhooks, CLI and authorized testing sandbox |
| 13 | Browser extension, mobile, password manager and optional MCP integrations |
| 14 | Organization roles, shared identities, governance and audit |
| 15 | Deliverability, load, recovery and security validation, then stable releases |

Phase 0 is the current foundation. Later phases are planned. Tenant isolation, durability, data ownership and self-hosting constrain implementation from the first applicable feature.
