# Local development

Use Go 1.27 or newer, Node 24.24 or newer, pnpm 12.29.0 and Docker Compose v2 or newer. GNU Make uses a POSIX shell. On Windows use WSL with Docker integration, or the PowerShell commands below.

## Dependency bootstrap

The initial Windows workspace could not reach the Go module proxy or npm registry. The Go checksum file, pnpm lockfile and generated sqlc output need to be produced and checked on a connected development machine. Use these commands once to create them and validate the selected versions:

```sh
go mod tidy
pnpm install --lockfile-only
go run github.com/sqlc-dev/sqlc/cmd/sqlc@v1.30.0 generate
```

Retain the generated lockfiles and Go query package as tracked source. Subsequent installs use `pnpm install --frozen-lockfile` and `go mod download`. The container build and CI expect the real lockfiles.

## Container and Vite workflow

```sh
make setup
make docker-up
make dev
```

`make dev` starts Vite and forwards `/api` and `/health` to the container. Set `MAILONYM_DEV_API_ORIGIN` in the shell or `web/.env.local` if the Go service runs at another origin.

## Independent Go and web development

From a POSIX shell, start PostgreSQL and Mailpit with `docker compose up -d --wait postgres mailpit`, then run `make migrate-up` and `make dev-api`. Open another shell for `make dev-web`. Stop the containerized app if it already uses port 8080.

The equivalent PowerShell commands are:

```powershell
go mod download
pnpm install --frozen-lockfile
docker compose up -d --wait postgres mailpit
$env:MAILONYM_DATABASE_URL = 'postgres://mailonym:development@127.0.0.1:5432/mailonym?sslmode=disable'
go run -buildvcs=false ./cmd/mailonym migrate -config configs/development.yaml up
go run -buildvcs=false ./cmd/mailonym serve -config configs/development.yaml
```

Run `pnpm dev` in a second shell. If a local PostgreSQL installation already listens on 5432, stop it or use a Compose override to publish another loopback port and update the host-side URL.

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
