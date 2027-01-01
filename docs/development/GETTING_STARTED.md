# Local development

Use Go 1.27 or newer, Node.js 24.24+ (24.x) or 26+, Bun 1.4.5 and Docker Compose v2 or newer. The Bun commands work from PowerShell and POSIX shells. GNU Make uses a POSIX shell.

## Install dependencies

Run these commands from the repository root, or use `make setup`. If you have an older checkout with dependencies installed by another package manager, move aside `node_modules` and `web/node_modules` first.

```sh
go mod download
bun install --frozen-lockfile
```

Commit changes to `bun.lock` with the corresponding manifest changes. CI and Docker use the same frozen install. Use `bun run test` to run the web workspace's Vitest suite. The shorter `bun test` selects Bun's built-in test runner.

For the host development workflow, `bun run dev:server` runs `go mod tidy` before starting PostgreSQL when `go.sum` is missing. If dependency setup fails, resolve the reported Go error and rerun the launcher.

## Start everything

With Docker running:

```sh
bun install
bun run dev:local
```

This starts PostgreSQL and Mailpit in Docker, runs migrations, and starts the Go API and the website. Open <http://127.0.0.1:5173> once the log says the HTTP server is listening. Sign-in emails arrive at <http://127.0.0.1:8025>. Ctrl+C stops the API and the website. The containers keep running for the next start, and `bun run infra:down` removes them and keeps their data.

Settings come from `.env.example`, then `.env` if it exists, then the shell. Only the API reads them, so the website never receives server secrets. PostgreSQL starts only when `MAILONYM_DATABASE_URL` names the Compose database. The command stops the containerized app first, because both use port 8080. Restart it after changing Go code. It does not start the LMTP receiver (`mailonym mail`).

The sections below run the parts separately.

## Container and Vite workflow

```sh
make setup
make docker-up
make dev
```

`make dev` starts Vite and forwards `/api` and `/health` to the container. Set `MAILONYM_DEV_API_ORIGIN` in the shell or `web/.env.local` if the Go service runs at another origin.

## Independent Go and web development

Run `bun run dev:server` in one terminal and `bun run dev` in another. The server script waits for PostgreSQL, runs migrations, and starts the Go API. Stop the containerized app if it already uses port 8080. If you need its capture UI, start Mailpit with `docker compose -f compose.yaml -f compose.dev.yaml up -d mailpit`. The second file publishes its ports to this computer.

On Windows, the launcher also checks `%ProgramFiles%\Go\bin` when the terminal PATH is stale. For commands such as `go mod tidy`, open a new terminal after installing Go, or add its bin directory to the current PowerShell session with `$env:Path += ";$env:ProgramFiles\Go\bin"`.

PostgreSQL is published at `127.0.0.1:15432`. If the port is unavailable, set `MAILONYM_DEV_DB_PORT` in the shell that runs the launcher. For example, in PowerShell:

```powershell
$env:MAILONYM_DEV_DB_PORT = '25432'
bun run dev:server
```

In a POSIX shell, run `MAILONYM_DEV_DB_PORT=25432 bun run dev:server`. Compose reuses the existing database volume when it changes the published port.

If `MAILONYM_DATABASE_URL` or `MAILONYM_DATABASE_URL_FILE` is set, `bun run dev:server` skips starting Compose and runs migrations against the specified development database before starting the API.

The Make equivalents are `docker compose up -d --wait postgres`, `make migrate-up`, and `make dev-api`, with `make dev-web` in a second terminal.

## Configuration

Built-in defaults are applied first. The config file explicitly selected by `-config`, or `MAILONYM_CONFIG` if there is no flag, overrides those defaults. The `MAILONYM_SERVER_HOST`, `MAILONYM_SERVER_PORT`, `MAILONYM_STORAGE_PATH`, `MAILONYM_LOG_LEVEL` and `MAILONYM_LOG_FORMAT` environment variables then override file values. Set either `MAILONYM_DATABASE_URL` or `MAILONYM_DATABASE_URL_FILE`. The CLI reads process environment and does not load dotenv files. `.env.example` documents local values.

The serve command creates the storage directory if necessary. Doctor checks an existing storage location and PostgreSQL connectivity. The migrate command accepts `up` and `status`. Run migrations explicitly on a single administrative process before serving. The Compose migration job handles this for development.

For local passwordless sign-in, run `bun run dev:local`. Request a link on `/login`, inspect it at `http://127.0.0.1:8025`, and confirm on `/verify`. The links are valid for 10 minutes and are single-use. The development skip remains available without an SMTP server. For Google sign-in, follow the [Clerk setup guide](CLERK.md). Never commit secret keys.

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

Set `MAILONYM_TEST_DATABASE_URL` to a disposable PostgreSQL database before `make test-integration`. That test applies both migration sets twice, reads the schema marker, and verifies that River completes a single probe job.

Run `bun run playwright install chromium` once. With the embedded app and database running, use `bun run test:e2e` or `make test-e2e`. Set `MAILONYM_E2E_URL` to override the app origin. Playwright also starts Vite on `127.0.0.1:5174` for the development-only sign-in preview.

Clean-checkout Go development uses the default build without embedded assets. `make build` builds Vite first and then uses `embed_web`. Production requires the contents of `web/dist` at build time, with no Node.js runtime requirement.
