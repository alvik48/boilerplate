---
id: repository-docs-deployment
title: 'Documentation deployment'
description: 'Documentation deployment and verification instructions.'
type: guide
audience: [developer, agent]
---

# Documentation Deployment

Use the Node.js version in `.nvmrc`, pnpm 10.20.0 and the monorepo root as build
context.
The application is a Node deployment because `/mcp` and search have route handlers.
Static export alone is insufficient.

## Configure and Build

Set environment variables in the build process (CI secret/config store or exported
shell variables). `pnpm docs:*` does not load `.env.local` into generation scripts.
The app-local `.env.example` documents safe values; never put service credentials
in a spec or public environment URL.

- `DOCS_ORIGIN`: canonical absolute origin, default `http://localhost:3002`.
- `DOCS_SOURCE_URL`: HTTPS repository blob URL including branch or commit; default
  `https://github.com/alvik48/boilerplate/blob/main`. Use an immutable commit in production.
- `DOCS_API_BACKEND_TEMPLATE_URL`: public example API base URL, default `http://localhost:3000`.
- `DOCS_REVISION`: optional release commit/label prefix; a content hash is always appended.

```sh
pnpm install --frozen-lockfile
pnpm docs:check
pnpm docs:build
pnpm docs:package
```

`docs:package` copies Next's standalone output and static files into a new
release directory, `apps/frontend.docs/dist/deploy/releases/<id>/`, then points
the `dist/deploy/current` symlink at it with an atomic rename. It never deletes
or overwrites a published release, and it refuses to replace a `current` that
is a real directory rather than a symlink. A failed package leaves the active
release and `current` unchanged. The task is not cached: every run publishes a
new release.

Start the current release through `scripts/start.mjs`:

```sh
PORT=3002 HOSTNAME=127.0.0.1 node apps/frontend.docs/scripts/start.mjs
```

`start.mjs` resolves `current` once, changes into that release and loads its
`server.js`. A later publication therefore never swaps files under a running
process; the next restart moves it to the new release. PM2's `monorepo-boilerplate_frontend_docs`
entry starts this script, and `bin/update.sh` publishes before it restarts PM2.
`tests/package.test.mjs` covers the publication, a failed package and the
pointer guard.

Source Markdown and backend folders are not required at runtime. Releases
accumulate under `dist/deploy/releases/`; delete old ones by hand, never the one
`current` points to.

## Reverse Proxy

Preserve Host as the canonical host and forward `/docs`, `/markdown`, `/openapi`,
`/api/search`, `/mcp`, `/llms.txt`, `/llms-full.txt` and `/sitemap.xml`. Serve Next
static assets from the same release. Terminate TLS at the proxy, limit MCP bodies to
64 KiB and apply per-client rate limits across replicas. The application additionally
allows 120 MCP requests per process per minute; clients must honor Retry-After.

POST `/mcp` uses SDK Streamable HTTP with JSON responses, no session affinity and no
long-lived GET stream. Set proxy timeouts above the application's 10-second budget.
If streaming is enabled in a future revision, disable proxy buffering for MCP.

## Atomic Releases and Rollback

Publish HTML/RSC, search, Markdown, specs and MCP from one artifact. Do not regenerate
content in a running production instance. Revision headers and MCP results identify
the release. Roll back by pointing `dist/deploy/current` at the previous release
directory and restarting `monorepo-boilerplate_frontend_docs`; keep service API versions independent of
documentation revisions.

## Validation in CI

Run `pnpm docs:check` on every docs or contract change, including root `docs/` edits;
package-only affected selection can miss them. CI runs both through the verify
script: `pnpm verify static` covers lint, typecheck, test, build and `docs:check`,
and `pnpm verify browser` runs the browser suites after `docs:prepare`.
The browser suite starts the development docs app and example backend to verify
hot reload as well as browser interactions. Validate the packaged production
artifact separately, including its routes with the backend stopped.
