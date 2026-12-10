---
id: repository-deployment
title: 'Deployment'
description: 'Server installation, the PM2 launch and the update script.'
type: guide
audience: [developer, agent]
---

# Deployment

The apps run under PM2 on one server, from a Git checkout of this repository.
`ecosystem.config.cjs` lists the processes and `bin/update.sh` updates them. The
documentation site has its own release rules in
[docs-deployment.md](docs-deployment.md).

## Services

| PM2 name        | App                  | Port | Started from                                  |
| --------------- | -------------------- | ---- | --------------------------------------------- |
| `frontend_docs` | `apps/frontend.docs` | 3002 | `scripts/start.mjs`, the current docs release |

Every new app adds its entry to `ecosystem.config.cjs`; the commented examples
there show a NestJS API and a Next.js app. Bind each process to `127.0.0.1` and
publish it through the reverse proxy. Add a row to this table in the same change.

## First Installation

1. Install the Node.js version in `.nvmrc`, pnpm through Corepack (the version
   comes from `packageManager` in `package.json`) and PM2.
2. Clone the repository and run `HUSKY=0 pnpm install --frozen-lockfile`.
3. Create every `.env` from the `.env.example` next to it. See [env.md](env.md).
4. Apply each database package's migrations with
   `pnpm --filter @packages/db-<name> run prisma:deploy`.
5. Build with `pnpm exec turbo run build --filter='!./templates/*'`, then publish
   the docs with `pnpm docs:package`.
6. Start the processes with `pm2 start ecosystem.config.cjs`, then `pm2 save`.

## Updating

Run `bin/update.sh` on the server. In order, it pulls, installs with the frozen
lockfile, applies migrations, builds through Turbo, publishes the docs release
and restarts PM2.

- `set -eu` stops it at the first failed command, before `pm2 restart`. That
  does not make a failed build harmless: `turbo run build` rewrites `dist/` and
  `.next/` in place under the running processes, and a process that restarts on
  its own (a crash, `max_memory_restart`) starts on whatever the build left.
  Only the docs app is isolated, by its release directories. Fix the cause and
  run the update again.
- The build runs through `turbo run`, not `pnpm --filter ... build`. A filtered
  pnpm script skips Turbo's `dependsOn`, so a database package would compile
  before its Prisma client exists and fail with TS2307.
- Templates are workspace packages but never deployed, so the build excludes
  them.
- Each database package needs one `prisma:deploy` line in the script. It reads
  that package's own `.env`, which `git pull` does not create.

`pm2 restart` keeps the script and working directory a process was first
started with. After changing either for an app in `ecosystem.config.cjs`,
recreate that process once:

```sh
pm2 delete <name> && pm2 start ecosystem.config.cjs --only <name> && pm2 save
```

A server that ran the docs app before release directories existed needs this
once for `frontend_docs`; until then it keeps serving the old
`dist/deploy/apps/frontend.docs/server.js`.

The `bin/pm2.*.sh` scripts wrap `pm2 start`, `stop`, `restart` and `delete` for
the whole ecosystem file.

## What An Install Does On The Server

`pnpm install` runs the root `prepare` script. It installs the Husky hooks,
links `.claude/skills` and `.codex/skills` and generates the subagents.
`HUSKY=0` skips the hooks, which a server that never commits does not need. The
other two steps are fast file operations.

The CodeGraph index is never built by an install: `pnpm codegraph:init` is a
manual, per-clone command. See [mcp-servers.md](mcp-servers.md#codegraph-index).

## Environment

PM2 passes the `env` block of an app entry to the process, and those values win
over the app's own env file. Keep ports and bind addresses there and everything
else in the app's `.env`. See [env.md](env.md).
