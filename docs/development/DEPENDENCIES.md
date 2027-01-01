# Dependency foundation

| Dependency | Phase 0 use |
| --- | --- |
| Chi | HTTP routing and response status tracking |
| pgx | PostgreSQL connection pooling and the Goose SQL adapter |
| Goose | Versioned application schema migrations |
| River | PostgreSQL-backed queue migrations and a disposable integration test |
| go.yaml.in/yaml/v3 | Strict decoding of local YAML configuration |
| React and React Router | Connectivity page and routing boundary |
| Vite and Tailwind | Development proxy, static bundle and stylesheet toolchain |
| matter-js | Rigid body physics for the landing page letters, loaded on demand |
| Biome, Vitest and Playwright | Frontend lint, unit and browser checks |
| PostgreSQL and Mailpit images | Local database and isolated email capture |

Go dependencies and frontend direct dependencies are versioned in their manifests. Track `go.sum` and `bun.lock` in Git. Check licenses and security advisories against the resolved graph before distributing the project. River's core is MPL-2.0 and the other project dependencies retain their own licenses. Review the release artifacts separately from build-only tools. Record final core and SDK licensing in [ADR-020](../decisions/ADR-020.md).
