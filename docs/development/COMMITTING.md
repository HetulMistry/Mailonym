# Committing

This guide covers how to structure, word and check commits and pull requests in Mailonym. Codex reads it through `AGENTS.md`, and Claude Code through `CLAUDE.md`, which imports `AGENTS.md`.

## Set up the hooks

Run once per clone:

```sh
git config core.hooksPath .githooks
```

- `.githooks/pre-commit` checks staged Go files with `gofmt` and staged web files with Biome. It changes nothing, so fix what it reports and stage again.
- `.githooks/commit-msg` checks the message with commitlint.

Do not bypass them with `--no-verify`, and keep commit signing on, unless the owner explicitly asks otherwise.

## Workflow

1. Look at `git branch -vv`, `git status --short`, the full diff and every untracked file.
2. Commit intended source, tests, docs and assets. Never commit secrets or local state such as `.env`, keys, tokens, real mail, `data/`, `bin/`, `web/dist/` or `test-results/`.
3. Leave changes you did not make alone. Ask if you cannot tell whose they are.
4. Split unrelated work into atomic commits and order them bottom-up.
5. Run the checks that cover the change.
6. Stage explicit paths with `git add -- <paths>`, never `git add .` or `git add -A`.
7. Check `git status --short` and `git log --oneline` again. Report each commit, the checks that ran, the checks that were skipped and whether the branch is unpushed.

## Message format

```text
<type>(<scope>): <imperative summary>

<optional body: why, or a trade-off the diff does not show>

Refs: <ticket keys>
```

| Type | Use for |
| --- | --- |
| `feat` | New API, mail, CLI or web capability |
| `fix` | Bug, security or compatibility fix |
| `docs` | Guides, ADRs, README, roadmap and agent instructions |
| `test` | Test additions or stabilization |
| `perf` | Performance improvement |
| `refactor` | Structural cleanup without a behavior change |
| `style` | Visual or formatting change without new behavior |
| `build` | Dependencies, lockfiles, Docker and release builds |
| `ci` | GitHub Actions workflows |
| `chore` | Repository configuration and local development setup |
| `revert` | Reverting an earlier commit |

Scopes:

- **Go:** the package directory under `internal/`, such as `api`, `app`, `auth`, `config`, `database`, `mail`, `storage` or `version`. Use `cli` for `cmd/mailonym`.
- **Frontend:** `web`.
- **Tests:** `integration`, `e2e`.
- **Docs:** `adr`, `architecture`, `community`, `design`, `development`.
- **Tooling:** `deps`, `dev`, `docker`, `github`, `lint`, `release`, `repo`, `workspace`.

Omit the scope for a change across several areas instead of inventing a vague one.

- Write the subject in the imperative, start it in lowercase and leave off the period. Aim for 72 characters or fewer.
- Most commits need no body.
- Put ticket keys in a `Refs:` trailer, and only keys the owner supplied.
- Add no `Co-Authored-By` or "Generated with" lines.

## Atomic commits

Each commit holds one logical change that can be reviewed or reverted alone. Keep a small fix with its test. If two unrelated changes share a file, stage only the relevant hunks.

Keep these together so that no commit is broken:

- a dependency manifest and its lockfile (`go.mod` with `go.sum`, `package.json` with `bun.lock`)
- an SQL query or migration and the generated Go code
- an API route and its `api/openapi.yaml` entry
- a document and the files it links to

Split larger features by layer, in this order:

1. Tooling, dependencies and configuration
2. `version`, `config`, `storage`, `database`
3. `mail`, `auth`
4. `api`, `app`, `cli`
5. `web`
6. Cross-cutting integration and E2E tests
7. Documentation and ADRs that describe the finished change

Put an ADR first when it records a decision the code depends on.

## Checks before committing

| Change | Commands |
| --- | --- |
| Go | `gofmt -l cmd internal web tests/integration`, `go vet ./...`, `go test ./...` |
| Concurrency or workers | `go test -race ./...` |
| Web | `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build` |
| User-facing web | The [frontend review workflow](../design/FRONTEND_RESOURCES.md#required-frontend-workflow) and `bun run test:e2e` |
| Queries or migrations | `make generate-sql`, then `make test-integration` with a disposable database |
| Compose or Dockerfile | `docker compose config --quiet`, `docker compose build app` |

Never edit a migration that an instance may already have applied. Add a new one. Say which checks were skipped, and never report an unrun check as passed.

## Amending, branches and pushing

- Amend only the latest commit, only while it is unpushed, and only for the same change.
- Commit on the current branch unless the owner names another.
- Push, force-push, tag, and open or merge pull requests only when the owner asks.

## Issues and pull requests

- Assign @HetulMistry to every issue and pull request, keep existing assignees and verify the assignment.
- Use a Conventional Commit subject as the pull request title.
- Fill in every section of the [pull request template](../../.github/PULL_REQUEST_TEMPLATE.md). Write "None" where a section does not apply.
- Keep private addresses, credentials and message content out of issues, pull requests and fixtures. Report vulnerabilities through the [security policy](../../SECURITY.md).
- Merge only after CI passes.

## Windows note

If `git status` lists a file as modified but `git diff --raw` shows nothing for it, only its line endings or timestamp changed. Refresh it with `git add -- <path>`. If `git diff --raw` lists it, read the diff first.
