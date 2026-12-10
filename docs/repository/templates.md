---
id: repository-templates
title: 'Templates'
description: 'Templates for contributors working in this monorepo.'
type: guide
audience: [developer, agent]
---

# Templates

New applications and database packages must be created by copying a template and
adapting it. Do not create new apps from a blank directory.

## Available Templates

- `templates/apps.backend` - NestJS backend service.
- `templates/apps.frontend` - Next.js App Router frontend.
- `templates/packages.db` - shared Prisma database package.

Templates are part of the workspace and should remain valid examples.

## Reference Features

Each app template ships a worked example carrying the layer contract, because a
template's shape is what an agent copies whether or not it reads the rules. They
are scaffolding: keep the structure, replace the content.

- **Backend** — `src/users/` has the full stack (controller → use-case service →
  `domain/` rule → `data/` access, with a unit test and a contract test), while
  `src/health/` deliberately has **no service** because it returns a constant.
  The contrast is the teaching: a layer appears when its responsibility appears.
- **Frontend** — `src/features/articles/` is a list with a **URL-owned filter**,
  showing `ui/` `model/` `api/`, the `index.ts` / `server.ts` split with
  `server-only`, and `'use client'` on the interactive piece alone.
- **DB** — `tests/transactions.test.mjs` covers the transaction helper without a
  database.

Deleting a reference feature is fine once real features replace it. Deleting the
_structure_ is not; `pnpm lint` and `pnpm deps:check` enforce it.

## General Copy Workflow

1. Copy the template's committed files to the target location (see the example
   below): never `cp -R`, which drags the template's `dist/`, `generated/`,
   `.next/` and `node_modules/` along, so the copy's tests can pass against the
   template's old build.
2. Rename `package.json` `name` to the final workspace package name.
3. Replace placeholder README content.
4. Replace placeholder app metadata, branding, ports, package names, and env
   variable names.
5. Add or update `.env.example` for any required runtime variables.
6. Add workspace dependencies with `workspace:*`.
7. Run `pnpm install` from the repository root.
8. Run focused quality checks for the new package through Turbo, so its task
   dependencies run first.

Each template carries its own `turbo.json`, ignore files, and a
`lint-staged.config.mjs` when it has a `format` script. Keep them in the copy: the `turbo.json` holds the task order the template
needs (the backend's contract test after `openapi:check`, a Next app's build
after its typecheck, a DB package's tasks after `prisma:generate`), and the root
`turbo.json` has no entry for the copy.

Template manifests reference every version with the `"catalog:"` specifier,
which resolves from the `catalog:` block in `pnpm-workspace.yaml`: each copy is
another consumer, so the template and its copies stay on one version. Copies that
stay inside this workspace need no change. When lifting a template out of the
repository, replace each `"catalog:"` with the literal version it resolves to.

Example:

```sh
mkdir apps/frontend.admin
git archive HEAD templates/apps.frontend | tar -x --strip-components=2 -C apps/frontend.admin
pnpm install
pnpm exec turbo run lint typecheck test build --filter=@apps/frontend.admin
```

`git archive` copies the committed template only; commit a template change
before copying from it.

## Backend App

Copy:

```sh
mkdir apps/backend.<name>
git archive HEAD templates/apps.backend | tar -x --strip-components=2 -C apps/backend.<name>
```

Required adaptations:

- `package.json` name: `@apps/backend.<name>`.
- README title and description.
- A free port: the `API_PORT` default in `src/main.ts`, `servers` in
  `src/api.config.ts` and `.env.example` change together.
- Env examples for `API_PORT`, `API_HOST`, `DOCS_ORIGINS`, and service-specific variables.
- `apiContract.serviceId` in package metadata and `src/api.config.ts` identity/version.
- A service entry with guide mappings in `apps/frontend.docs/services.ts` and its
  `package#openapi:check` dependency in the docs generation task in `turbo.json`.
- Dependencies for shared DB packages, for example
  `"@packages/db-core": "workspace:*"`.
- Module names, controllers, and health routes if the template defaults are not
  sufficient.
- Replace the `src/users/` reference feature with real ones, and replace
  `docs/integration/users.md` with a guide for the real operations. Every
  operation needs an authored guide or `pnpm docs:check` fails.

Then run:

```sh
pnpm install
pnpm exec turbo run lint typecheck test build --filter=@apps/backend.<name>
```

See [backend.md](backend.md).

## Frontend App

Copy:

```sh
mkdir apps/frontend.<name>
git archive HEAD templates/apps.frontend | tar -x --strip-components=2 -C apps/frontend.<name>
```

Required adaptations:

- `package.json` name: `@apps/frontend.<name>`.
- `dev` and `start` ports in `package.json`, and `baseURL` and the web server URL
  in `playwright.config.ts`.
- `metadata` in `src/app/layout.tsx`.
- Placeholder `App name` copy and the composition in `src/app/page.tsx`.
- Global styles and theme imports according to the app design.
- Dependencies on `@packages/ui` when using shared UI.
- `.env.example` for app variables. Public browser variables must use
  `NEXT_PUBLIC_`.
- Replace `src/features/articles/` and `src/shared/theme-showcase.tsx` with real
  features, and the tests under `tests/` with real ones. `baseURL` in
  `playwright.config.ts` must match the app's port.

Then run:

```sh
pnpm install
pnpm exec turbo run lint typecheck test build --filter=@apps/frontend.<name>
```

See [frontend.md](frontend.md).

## Database Package

Copy:

```sh
mkdir packages/db-<name>
git archive HEAD templates/packages.db | tar -x --strip-components=2 -C packages/db-<name>
```

Required adaptations:

- `package.json` name: `@packages/db-<name>`.
- README title and command examples.
- `.env.example`: the `POSTGRES_URL` database name and the package name in the
  command comments.
- A `prisma:deploy` line for the package in `bin/update.sh`.
- `prisma/schema.prisma` models, enums, and table mappings.
- Generated Prisma import paths only if generator output changes.
- Package exports if adding new public modules.
- Replace `tests/transactions.test.mjs` as the helpers it covers change. Tests
  run against `dist/`, so `test` depends on `build`. Keep `tests/builds.test.mjs`:
  it proves that both the ESM and the CommonJS build load.

Then run:

```sh
pnpm install
pnpm --filter @packages/db-<name> prisma:format
pnpm exec turbo run typecheck test build --filter=@packages/db-<name>
```

See [databases.md](databases.md).

## Template Maintenance

When a pattern becomes standard across two or more apps or packages, update the
relevant template. Keep templates minimal, but make sure new packages start with
correct lint, typecheck, env, and build behavior.
