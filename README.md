# Mailonym

Mailonym is an early-stage, self-hosted email identity and privacy project. It will let people manage multiple email identities from one inbox on their own infrastructure.

## Phase 0 foundation

The repository defines one Go application with a React, TypeScript, Vite and Tailwind web workspace. PostgreSQL handles application data and River jobs. The filesystem adapter provides local storage. The development stack includes Mailpit for isolated email testing. The API currently exposes liveness, readiness and version endpoints.

The landing page includes an interactive alias demo, local setup links, an FAQ and API connectivity in the footer. Try the demo with `pnpm dev` alone. The three sample addresses use the reserved `.example` domain. Switches change only the current page and reset on reload. Real aliases, receiving, forwarding, inboxes, reverse aliases, privacy controls, custom domains, webhooks and SDKs are roadmap features.

## Develop locally

Install Go 1.27+, Node.js 24.24+ (24.x) or 26+, pnpm 12.29.0, and Docker with Compose. Start Docker and run these commands from the repository root in PowerShell, WSL, or another shell.

**First-time setup**

```sh
pnpm install --no-frozen-lockfile
```

This completes the pnpm workspace lockfile. Once the lockfile is complete, use `pnpm install --frozen-lockfile` for routine installs.

**Terminal 1 — PostgreSQL and the Go API**

```sh
pnpm dev:server
```

If `go.sum` is missing, the launcher runs `go mod tidy` first. This requires access to the Go module proxy. The launcher then starts the local PostgreSQL container on `127.0.0.1:15432`, waits for it to be healthy, runs migrations, and starts the Go API. If Windows refuses the PostgreSQL port or another service uses it, set `MAILONYM_DEV_DB_PORT` in your shell before running `pnpm dev:server`. If the Compose app is already using port 8080, run `docker compose stop app` first. Restart `pnpm dev:server` after changing Go code.

**Terminal 2 — Vite frontend**

```sh
pnpm dev
```

Open [the dev UI](http://127.0.0.1:5173). Vite reloads frontend changes and proxies `/api` and `/health` to the Go server on port 8080. Check [API readiness](http://127.0.0.1:8080/health/ready) if the UI reports a connection problem.

Stop each dev server with `Ctrl+C`. Run `docker compose down` to stop the Compose stack and retain its volumes.

For the Make and containerized workflows, Mailpit, and database overrides, see the [development guide](docs/development/GETTING_STARTED.md).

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
