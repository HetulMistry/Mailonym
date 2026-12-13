# Local development

Use Go 1.27 or newer, Node.js 24.24+ (24.x) or 26+, pnpm 12.29.0 and Docker Compose v2 or newer. The pnpm commands work from PowerShell and POSIX shells. GNU Make uses a POSIX shell.

## Dependency bootstrap

The initial Windows workspace could not reach the Go module proxy or npm registry. The Go checksum file, pnpm lockfile and generated sqlc output need to be produced and checked on a connected development machine. Use these commands once to create them and validate the selected versions:

```sh
go mod tidy
pnpm install --lockfile-only
go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.30.0 generate
```

Retain the generated lockfiles and Go query package as tracked source. Subsequent installs use `pnpm install --frozen-lockfile` and `go mod download`. The container build and CI expect the real lockfiles.

For the host development workflow, `pnpm dev:server` runs `go mod tidy` before starting PostgreSQL when `go.sum` is missing. If dependency setup fails, resolve the reported Go error and rerun the launcher.

## Container and Vite workflow

```sh
make setup
make docker-up
make dev
```

`make dev` starts Vite and forwards `/api` and `/health` to the container. Set `MAILONYM_DEV_API_ORIGIN` in the shell or `web/.env.local` if the Go service runs at another origin.

## Independent Go and web development

Run `pnpm dev:server` in one terminal and `pnpm dev` in another. The server script waits for PostgreSQL, runs migrations, and starts the Go API. Stop the containerized app if it already uses port 8080. Start Mailpit separately with `docker compose up -d mailpit` if you need its capture UI.

On Windows, the launcher also checks `%ProgramFiles%\Go\bin` when the terminal PATH is stale. For commands such as `go mod tidy`, open a new terminal after installing Go, or add its bin directory to the current PowerShell session with `$env:Path += ";$env:ProgramFiles\Go\bin"`.

PostgreSQL is published at `127.0.0.1:15432`. If the port is unavailable, set `MAILONYM_DEV_DB_PORT` in the shell that runs the launcher. For example, in PowerShell:

```powershell
$env:MAILONYM_DEV_DB_PORT = '25432'
pnpm dev:server
```

In a POSIX shell, run `MAILONYM_DEV_DB_PORT=25432 pnpm dev:server`. Compose reuses the existing database volume when it changes the published port.

If `MAILONYM_DATABASE_URL` or `MAILONYM_DATABASE_URL_FILE` is set, `pnpm dev:server` skips starting Compose and runs migrations against the specified development database before starting the API.

The Make equivalents are `docker compose up -d --wait postgres`, `make migrate-up`, and `make dev-api`, with `make dev-web` in a second terminal.

## Configuration

Built-in defaults are applied first. The config file explicitly selected by `-config`, or `MAILONYM_CONFIG` if there is no flag, overrides those defaults. The `MAILONYM_SERVER_HOST`, `MAILONYM_SERVER_PORT`, `MAILONYM_STORAGE_PATH`, `MAILONYM_LOG_LEVEL` and `MAILONYM_LOG_FORMAT` environment variables then override file values. Set either `MAILONYM_DATABASE_URL` or `MAILONYM_DATABASE_URL_FILE`. The CLI reads process environment and does not load dotenv files. `.env.example` documents local values.

The serve command creates the storage directory if necessary. Doctor checks an existing storage location and PostgreSQL connectivity. The migrate command accepts `up` and `status`. Run migrations explicitly on a single administrative process before serving. The Compose migration job handles this for development.

## Build and verify

```sh
make build
make lint
make typecheck
make test
go test -race ./...
make generate-sql
docker compose config --quiet
```

Set `MAILONYM_TEST_DATABASE_URL` to a disposable PostgreSQL database before `make test-integration`. That test applies both migration sets twice, reads the schema marker, and verifies that River completes a single probe job. Use `pnpm exec playwright install chromium`, then `make test-e2e` against the embedded frontend and a running database. Override `MAILONYM_E2E_URL` for a different origin.

Clean-checkout Go development uses the default build without embedded assets. `make build` builds Vite first and then uses `embed_web`. Production requires the contents of `web/dist` at build time, with no Node.js runtime requirement.
