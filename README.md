# Mailonym

Mailonym is a free, self-hosted email client in development. The [first complete release](ROADMAP.md) will bring mailboxes on your own custom domains and existing email accounts into one inbox, with aliases, masked replies and privacy controls. All features, including multiple custom domains, will be free.

## Current development build

The [planned architecture](docs/decisions/ADR-023.md) uses native Rust on the server and Rust compiled to WebAssembly in the browser. Today's checkout still uses Go, React, TypeScript, Vite and Tailwind. PostgreSQL stores application data, the filesystem stores raw mail and Mailpit captures development email. The API covers health, version and initial authentication flows.

The landing page includes an interactive alias demo, local setup links, an FAQ and API connectivity in the footer. Try the demo with `bun run dev` alone. The three sample addresses use the reserved `.example` domain. Switches change only the current page and reset on reload. Real aliases, receiving, forwarding, inboxes, reverse aliases, privacy controls, custom domains, webhooks and SDKs are roadmap features.

## Develop locally

Install Go 1.27+, Node.js 24.24+ (24.x) or 26+, Bun 1.4.5, and Docker with Compose. Start Docker and run these commands from the repository root in PowerShell, WSL, or another shell.

**Install dependencies**

```sh
bun install --frozen-lockfile
```

**Start everything**

```sh
bun run dev:local
```

This starts PostgreSQL and Mailpit in Docker, runs migrations, and starts the Go API and the website. When the log says the HTTP server is listening, open [the dev UI](http://127.0.0.1:5173). Sign-in emails arrive in [Mailpit](http://127.0.0.1:8025).

Vite reloads frontend changes. Restart the command after changing Go code. If `go.sum` is missing, the first start creates it, which requires access to the Go module proxy. If Windows refuses the PostgreSQL port or another service uses it, set `MAILONYM_DEV_DB_PORT` in your shell first. Check [API readiness](http://127.0.0.1:8080/health/ready) if the UI reports a connection problem.

Press `Ctrl+C` to stop the API and the website. Run `bun run infra:down` to remove the containers and keep their data.

To run the parts in separate terminals, or for the Make and containerized workflows and database overrides, see the [development guide](docs/development/GETTING_STARTED.md).

## Repository

| Path | Responsibility |
| --- | --- |
| `cmd/mailonym`, `internal` | CLI, HTTP lifecycle, config, migrations, versioning and storage |
| `web` | Vite workspace, frontend tests and Go embedding entry points |
| `api` | OpenAPI for implemented routes |
| `deploy`, `compose.yaml`, `Dockerfile` | Local deployment and future mail infrastructure boundaries |
| `tests` | Disposable PostgreSQL and browser smoke tests |
| `.github` | CI and contribution workflows |
| `docs` | Architecture, operational guides and ADRs |

See the [system design](docs/architecture/SYSTEM_DESIGN.md), [roadmap](ROADMAP.md), [contribution guide](CONTRIBUTING.md), and [security policy](SECURITY.md). Development Compose is for local use. The proposed licenses are AGPL-3.0 for the core and Apache-2.0 for future SDKs. Final approval and dependency license review are pending.
