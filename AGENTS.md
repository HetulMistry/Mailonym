# Mailonym engineering instructions

Read the [architecture](docs/architecture/SYSTEM_DESIGN.md), [decisions](docs/decisions/README.md) and the relevant API or deployment contract before changing a module. Propose an ADR when a change affects accepted architecture. Stay within the assigned phase and preserve existing work.

Use explicit Go dependency wiring and small domain-facing APIs. Update OpenAPI, migrations, documentation and targeted tests alongside changes. Use conventional commits when asked to commit. Report changes, files, decisions, actual verification, remaining limits, relevant security considerations and a suggested commit message.

Treat inbound mail as untrusted. Keep SMTP transport in Postfix, LMTP private, and relay authorization explicit. Resolve ownership within the workspace and use the SMTP envelope for recipient decisions. Require authorization for object access. Keep secrets, headers used for authentication, message bodies and attachment content out of logs. Keep retired email identities reserved against reassignment to unrelated users.

Acknowledge mail only after durable storage and the metadata/job transaction succeed. Make workers idempotent and cancellation-aware. Bound retries and resource use. Account for partial failure and preserve data during recovery.

Use owner-approved frontend resources recorded in the design inventory. The engineering-only page may display API connectivity while those resources are pending. Keep the default distribution self-hostable without commercial feature gates, mandatory SaaS, or external telemetry.

Follow the [frontend review workflow](docs/design/FRONTEND_RESOURCES.md#required-frontend-workflow) for every user-facing web change. Use shadcn/ui for shared product components and Motion as the sole animation library when animation is needed. Apply both pinned review guides. Require explicit owner approval before changing the frontend stack, either review tool, its pinned revision, or this workflow.
