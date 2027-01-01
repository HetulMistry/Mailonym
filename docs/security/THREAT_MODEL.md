# Threat model

The development build trusts the local operator and test network. Initial sign-in and sessions exist. Workspace authorization is pending and the dashboard still uses fixtures.

| Threat | Required control when the relevant surface ships |
| --- | --- |
| Open relay or email flooding | Validate envelope recipients, restrict relay, and apply per-source quotas |
| Domain takeover or catch-all interception | Verify exclusive domain control, recheck claims and honor retired address reservations before catch-all delivery |
| Connected account abuse | Restrict provider destinations, require verified TLS, isolate encrypted credentials and stop sync and submission on revocation |
| Forged client state or sender selection | Treat Wasm inputs as untrusted and recheck mailbox, sender and attachment permissions on the server |
| Email enumeration or cross-tenant reads | Enforce tenant ownership and use uniform public failures |
| HTML XSS, malicious attachments and SSRF | Sanitize rendered email, isolate resources, and mediate outbound fetches |
| Forwarding loops and queue exhaustion | Track envelope and route history, use bounded retries and quotas |
| Credentials or private content exposure | Use secret files, redact logs, keep storage private and authorize every object read |
| Signed webhook forgery | Scope secrets per endpoint, validate signatures and bound replay |
| Compromised dependencies or backups | Resolve pinned dependencies, scan releases, encrypt exports and rehearse restore |

Define retention per tenant and identity. Keep alias tombstones long enough to prevent identity reassignment according to policy. Review retention and audit data before enabling multi-user deployment. Prometheus and OpenTelemetry are possible opt-in integrations.
