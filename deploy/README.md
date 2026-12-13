# Deployment configuration

The active development deployment lives in root Compose and the root Dockerfile. Planned service-specific configurations will live at `deploy/postfix`, `deploy/rspamd`, `deploy/postsrsd`, `deploy/valkey`, `deploy/caddy` and `deploy/clamav` as each integration gets a tested entry point.

See [deployment profiles](../docs/deployment/SELF_HOSTING.md) and the [mail flow](../docs/architecture/MAIL_FLOW.md).
