# Deployment profiles

The runtime image uses `scratch` with the static Mailonym binary and the build image's CA bundle. It has no shell or package manager. Run diagnostics with `docker compose run --rm app doctor` and give UID 10001 write access to the private mail volume.

| Profile | Status | Components |
| --- | --- | --- |
| Development | Phase 0 configuration | Mailonym, PostgreSQL, Mailpit and named volumes |
| Personal | Planned | Development core plus Postfix, Rspamd, PostSRSd, Valkey and Caddy, with public domains and TLS owned by the operator |
| Community | Planned | Personal profile plus instance policy, tenant access controls and optional ClamAV |
| Distributed | Deferred | Independently scalable HTTP, mail ingress and workers backed by shared storage |

The app uses a non-root service account in the container and stores mail under `/var/lib/mailonym/mail`. Current Compose publishes localhost ports and uses local credentials. Mailpit is on an internal capture network and has no configured relay. Plain SMTP on the machine is only the Mailpit test endpoint. There is no Mailonym SMTP listener at this phase.

Development Compose can send login links to Mailpit on its internal capture network. Inspect links at `http://127.0.0.1:8025`. The captured email does not leave the host. For public deployment configure `MAILONYM_PUBLIC_URL` with HTTPS, an operator-controlled SMTP relay, and optionally Clerk keys for Google sign-in; follow the [Clerk setup](../development/CLERK.md). The dev preview flag is absent from production builds. Workspace content remains a fixture until authorization and mailbox modules ship.

For a local Phase 1 LMTP ingestion test, run migrations, set `MAILONYM_LMTP_PORT=2526` and `MAILONYM_LMTP_RECIPIENT=test@example.test`, then run `mailonym mail`. The listener binds only `127.0.0.1` and is not included in Compose. Configure a private Postfix transport separately after recipient validation and retry behavior are in place. This command only persists mail and pending jobs; it does not deliver messages to an inbox.

## Search engines

Builds carry `noindex` by default, so a private installation asks search engines to leave it out. To publish the landing page, set its public origin at build time:

```sh
docker build --build-arg MAILONYM_SITE_URL=https://mail.example .
```

For a build without Docker, set the same variable before `bun run build`. The build then adds the canonical address, sharing image, structured data and sitemap entry. The server keeps sign-in, the app and unknown paths out of search either way. This setting is separate from `MAILONYM_PUBLIC_URL`, which builds sign-in links.

The sitemap and `robots.txt` come from `web/seo.ts`, and the summary for AI assistants is `web/public/llms.txt`. Update that summary when features ship. Run `node scripts/social-image.mjs` after changing the logo, headline or mailbox artwork.

## Operations

Use `docker compose config --quiet` to validate configuration. Use `docker compose down` to stop services while retaining volumes. For troubleshooting, view `docker compose ps -a` and `docker compose logs migrate app postgres mailpit`. Check `/health/live` for HTTP liveness and `/health/ready` for required dependencies. If a migration fails, review PostgreSQL logs and also confirm the role and database selected in the URL. No rollback or deletion runs automatically.

Release engineering is deferred. The GoReleaser scaffold targets AMD64 and ARM64 after the web build exists. Establish semver, verified signed checksums, container provenance and SBOMs before publishing binaries or GHCR images.
