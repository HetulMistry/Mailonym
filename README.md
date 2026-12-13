# Mailonym

Mailonym is an early-stage, self-hosted email identity and privacy project. It will let people manage multiple email identities from one inbox on their own infrastructure.

## Phase 0 foundation

The repository defines one Go application with a React, TypeScript, Vite and Tailwind web workspace. PostgreSQL handles application data and River jobs. The filesystem adapter provides local storage. The development stack includes Mailpit for isolated email testing. The API currently exposes liveness, readiness and version endpoints.

The frontend displays API connectivity while Mailonym's design resources are pending. Alias management, receiving, forwarding, inboxes, reverse aliases, privacy controls, custom domains, webhooks and SDKs are roadmap features.

## Develop locally

### Windows PowerShell

Install Go 1.27+, Node.js 24.24+ (24.x) or 26+, pnpm 12.29.0, and Docker Desktop with Compose. Start Docker Desktop and run these commands from the repository root.

**First-time setup**

```powershell
go mod tidy
pnpm install --no-frozen-lockfile
```

These commands populate `go.sum` and complete the pnpm workspace lockfile. They need access to the Go and npm registries. Once both lockfiles are complete, use `go mod download` and `pnpm install --frozen-lockfile` for routine installs.

**Terminal 1 — PostgreSQL and the Go API**

```powershell
docker compose up -d --wait postgres
$env:MAILONYM_DATABASE_URL = 'postgres://mailonym:development@127.0.0.1:5432/mailonym?sslmode=disable'
go run -buildvcs=false ./cmd/mailonym migrate -config configs/development.yaml up
go run -buildvcs=false ./cmd/mailonym serve -config configs/development.yaml
```

Run `serve` after the migration exits successfully. If the Compose app is already using port 8080, run `docker compose stop app` before starting the local Go API. Restart `go run` after changing Go code.

**Terminal 2 — Vite frontend**

```powershell
pnpm dev
```

Open [the dev UI](http://127.0.0.1:5173). Vite reloads frontend changes and proxies `/api` and `/health` to the Go server on port 8080. Check [API readiness](http://127.0.0.1:8080/health/ready) if the UI reports a connection problem.

Stop each dev server with `Ctrl+C`. Run `docker compose down` to stop the Compose stack and retain its volumes.

### WSL or another POSIX shell

After the initial lockfile setup, use Make with Docker running:

```sh
make setup
docker compose up -d --wait postgres
make migrate-up
make dev-api
```

Run `make dev-web` in a second terminal. For the containerized API workflow, Mailpit, and additional configuration, see the [development guide](docs/development/GETTING_STARTED.md).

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
