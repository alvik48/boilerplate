# @packages/typescript-config

Shared `tsconfig` bases. A package extends one of them and adds only what is its
own, such as `outDir` or `include`.

| File                 | Extended by                                                 |
| -------------------- | ----------------------------------------------------------- |
| `base.json`          | The other files in this package                             |
| `nest.json`          | The backend template and NestJS apps copied from it         |
| `node.json`          | `api-contracts`, `docs-core`, `mcp`, the DB template        |
| `nextjs.json`        | The docs app, the frontend template and apps copied from it |
| `react-library.json` | `@packages/ui`                                              |

Prefer changing a compiler option here over copying it into a consumer; see
[development-rules.md](../../docs/repository/development-rules.md#shared-config-rules)
and [quality.md](../../docs/repository/quality.md#typechecking).
