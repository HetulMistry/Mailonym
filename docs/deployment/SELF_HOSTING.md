# Deployment profiles

| Profile | Status | Components |
| --- | --- | --- |
| Development | Phase 0 configuration | Mailonym, PostgreSQL, Mailpit and named volumes |
| Personal | Planned | Development core plus Postfix, Rspamd, PostSRSd, Valkey and Caddy, with public domains and TLS owned by the operator |
| Community | Planned | Personal profile plus instance policy, tenant access controls and optional ClamAV |
| Distributed | Deferred | Independently scalable HTTP, mail ingress and workers backed by shared storage |

The app uses a non-root service account in the container and stores mail under `/var/lib/mailonym/mail`. Current Compose publishes localhost ports and uses local credentials. Mailpit is on an internal capture network and has no configured relay. Plain SMTP on the machine is only the Mailpit test endpoint. There is no Mailonym SMTP listener at this phase.

Use `docker compose config --quiet` to validate configuration. Use `docker compose down` to stop services while retaining volumes. For troubleshooting, view `docker compose ps -a` and `docker compose logs migrate app postgres mailpit`. Check `/health/live` for HTTP liveness and `/health/ready` for required dependencies. If a migration fails, review PostgreSQL logs and also confirm the role and database selected in the URL. No rollback or deletion runs automatically.

Release engineering is deferred. The GoReleaser scaffold targets AMD64 and ARM64 after the web build exists. Establish semver, verified signed checksums, container provenance and SBOMs before publishing binaries or GHCR images.
