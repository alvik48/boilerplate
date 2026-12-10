# @packages/eslint-config

Shared ESLint flat configs for the workspace. Prettier runs inside ESLint.

| Export                    | Used by                                                                       |
| ------------------------- | ----------------------------------------------------------------------------- |
| `./base`                  | `api-contracts`, `docs-core`, `mcp`, the DB template                          |
| `./backend`               | The backend template and NestJS apps copied from it                           |
| `./next`                  | The docs app, the frontend template and Next.js apps copied from it           |
| `./react-library`         | `@packages/ui`                                                                |
| `./fast`                  | `config/eslint.config.fast.mjs`, the syntax-only pass run before a commit     |
| `./rules/boundaries`      | Import-boundary rules between layers and packages, included by the configs    |
| `./rules/thin-controller` | The local rule that keeps a NestJS controller method to one collaborator call |

Each consumer's `eslint.config.mjs` only calls its config with its own directory.
Prefer changing a rule here over overriding it in a consumer; see
[development-rules.md](../../docs/repository/development-rules.md#shared-config-rules).

```sh
pnpm --filter @packages/eslint-config lint
pnpm --filter @packages/eslint-config test
```

The tests assert the fixtures in `fixtures/valid/` and `fixtures/invalid/`. See
[quality.md](../../docs/repository/quality.md#guardrail-fixtures) for the rules
and the fixtures.
