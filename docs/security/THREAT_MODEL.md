# Threat model

The phase-zero workload trusts the development operator and local test network. Its HTTP surface serves version, health results, and static assets. It exercises redacted configuration validation, restrictive response headers, loopback bindings and private storage. Production authentication and authorization are planned.

| Threat | Required control when the relevant surface ships |
| --- | --- |
| Open relay or email flooding | Validate envelope recipients, restrict relay, and apply per-source quotas |
| Email enumeration or cross-tenant reads | Enforce tenant ownership and use uniform public failures |
| HTML XSS, malicious attachments and SSRF | Sanitize rendered email, isolate resources, and mediate outbound fetches |
| Forwarding loops and queue exhaustion | Track envelope and route history, use bounded retries and quotas |
| Credentials or private content exposure | Use secret files, redact logs, keep storage private and authorize every object read |
| Signed webhook forgery | Scope secrets per endpoint, validate signatures and bound replay |
| Compromised dependencies or backups | Resolve pinned dependencies, scan releases, encrypt exports and rehearse restore |

Define retention per tenant and identity. Keep alias tombstones long enough to prevent identity reassignment according to policy. Review retention and audit data before enabling multi-user deployment. Prometheus and OpenTelemetry are possible opt-in integrations.
