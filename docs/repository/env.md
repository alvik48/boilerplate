---
id: repository-env
title: 'Environment Files'
description: 'Environment Files for contributors working in this monorepo.'
type: guide
audience: [developer, agent]
---

# Environment Files

## Policy

- Never commit real `.env` files.
- Commit `.env.example` files for every package that needs environment
  variables.
- Keep env files closest to the package that owns the variables.
- Root `.env` is allowed only for values that are truly repository-wide.
- Learn a variable from `.env.example` files and code. Never open a real env
  file to find out.
- Do not put browser secrets in frontend env files.

The repository `.gitignore` ignores common dotenv files:

```text
.env
.env.development.local
.env.test.local
.env.production.local
.env.local
```

## Placement

Use this placement by default:

```text
apps/backend.<name>/.env
apps/backend.<name>/.env.example
apps/frontend.<name>/.env.local
apps/frontend.<name>/.env.example
packages/db-<name>/.env
packages/db-<name>/.env.example
```

A variable already set in the process environment wins over the file. Two
tools decide what that environment holds before the app reads its file:

- **Turbo.** Turborepo runs tasks in strict env mode and drops every shell
  variable a task does not declare. A task that needs one from the shell lists it
  in its `env` in `turbo.json`, as the DB template does for `POSTGRES_URL` and the
  root `test:integration` task does for `DATABASE_URL_TEST`. Env files on disk are
  not affected, because each app reads its own file. The root `build` task lists
  `.env*` as an input, so editing an env file invalidates the build cache.
- **PM2.** The `env` block of an app in `ecosystem.config.cjs` overrides the same
  name in that app's env file, so such a line in the file has no effect under
  PM2.

## Backend Variables

Common backend variables:

```text
API_HOST=0.0.0.0
API_PORT=3000
POSTGRES_URL=postgresql://user:password@127.0.0.1:5432/db?schema=public
```

Backend apps may read secrets server-side. Document every required variable in
the app README and `.env.example`.

## Frontend Variables

- Use `NEXT_PUBLIC_` only for values safe to expose to the browser.
- Server-only values must be read only in Server Components, route handlers, or
  server actions.
- Do not pass secrets through Client Component props.
- Next.js inlines a `NEXT_PUBLIC_` value into the browser bundle at build time,
  and only for a literal `process.env.NEXT_PUBLIC_<NAME>` reference. Dynamic
  access (`process.env[name]`) and destructuring (`const { X } = process.env`)
  stay `undefined` in the browser. The value is fixed at build, so change it and
  rebuild.

Example:

```text
NEXT_PUBLIC_APP_ENV=local
BACKEND_INTERNAL_URL=http://127.0.0.1:3000
```

`BACKEND_INTERNAL_URL` is server-only. Do not reference it in Client Components.

## Database Variables

Database packages use package-local `.env` files for Prisma CLI commands.
`templates/packages.db/prisma.config.ts` loads env with:

```ts
import 'dotenv/config';
```

Current template variable:

```text
POSTGRES_URL=postgresql://user:password@127.0.0.1:5432/db?schema=public
```

If a DB package uses a different provider or multiple URLs, document each one in
that package's `.env.example`.

## Adding A Variable

1. Read it in the package that owns it. A Nest backend reads it through
   `ConfigService` in the owning service; keep direct `process.env` reads to
   bootstrap code such as `src/main.ts`.
2. A browser value in a Next.js app gets the `NEXT_PUBLIC_` prefix and a literal
   `process.env.NEXT_PUBLIC_<NAME>` reference. A server-only value has no prefix
   and is read only in server code.
3. If a Turbo task needs it from the shell, declare it in that task's `env`, in
   the package's `turbo.json` when only that package needs it.
4. Add the name with a placeholder value to the package's `.env.example`, and
   document it in the package README and in this file when it is shared.
5. If the app's `env` block in `ecosystem.config.cjs` sets the same name, that
   value wins under PM2; change it there.

**Renaming a variable.** Search the old name in `apps/`, `packages/`,
`templates/`, `ecosystem.config.cjs`, `turbo.json`, `docs/` and every
`.env.example`. Env files on hosts are not in Git, so update them by hand.

## Agent Rules

- Never open a real env file (`.env`, `.env.local` or any other); read
  `.env.example` files and code instead.
- Before running migrations, confirm which package owns the target `.env`.
- Do not print real secrets in logs or final answers.
- If a command fails because env is missing, report the missing variable name and
  package path, not the expected secret value.
- When adding a new required env variable, update `.env.example`, package README,
  and any deployment docs in the same change.

## Documentation Variables

`apps/frontend.docs/.env.example` documents `DOCS_ORIGIN`, `DOCS_SOURCE_URL`,
`DOCS_API_BACKEND_TEMPLATE_URL` and `DOCS_REVISION`. Export them into the build
process for generation; root docs commands do not automatically load `.env.local`.
They affect published artifacts and Turbo hashes. Never include credentials in
public URLs. Runtime Host validation uses the origin baked into the manifest.

The backend's `DOCS_ORIGINS` sets allowed browser origins for direct playground
requests. It defaults to `http://localhost:3002`. See [deployment](docs-deployment.md).
