---
id: repository-development-rules
title: 'Development Rules'
description: 'Development Rules for contributors working in this monorepo.'
type: guide
audience: [developer, agent]
---

# Development Rules

## Precedence

When two sources disagree, follow them in this order:

**repository docs > package config > skill examples**

Repository documents state this project's decisions. Package config encodes them
mechanically. Skills are mostly third-party domain guidance, written without
knowledge of this repository, and their examples are the least authoritative
thing in the tree. A skill example that contradicts a repository rule is a defect
in the skill — fix the skill's text and mark the edit, per
[skills.md](skills.md#editing-a-skill).

## Core Rules

- Read the root [README.md](../../README.md) first.
- Inspect existing package patterns before adding abstractions.
- Keep changes scoped to the task and ownership boundary.
- Put reusable code in `packages/*`; keep `apps/*` focused on deployment and
  composition.
- Use templates for new apps and database packages. Do not scaffold from an
  external generator unless the user explicitly asks and the result is adapted
  back to repository conventions.
- Declare all cross-package dependencies with `workspace:*`.
- Do not hand-edit generated output.
- Do not commit secrets, local data, caches, build output, or `node_modules`.

## Turborepo Rules

- Package scripts own task logic.
- Root scripts delegate to `turbo run <task>`.
- In package.json, CI, and scripts, write `turbo run`, not `turbo` shorthand.
- Let Turbo order package tasks through dependency declarations and
  `dependsOn`. Do not add manual prebuild scripts to build dependencies.
- Use filtered commands for focused work:
  `pnpm --filter <package> <script>`.
- Use `--affected` for changed-package workflows when CI or a large workspace
  needs it.

The current root `dev` script is `turbo run dev --parallel`; use it only when
you intentionally want every independent dev task. For day-to-day work, prefer a
filtered `dev` command for the app you are touching.

## Shared Config Rules

- Prefer `@packages/eslint-config` over duplicating ESLint rules in apps.
- Prefer `@packages/typescript-config` over copying full tsconfig bodies.
- If a local package still carries copied config from a template, consider
  switching it to the shared config when doing related work.
- Keep Prettier behavior aligned with root `.prettierrc`.

## Dependency Rules

- Add dependencies to the package that uses them.
- Add shared tooling dependencies to the config package only when the config
  needs them.
- Do not rely on transitive dependencies from another workspace package.
- Keep runtime dependencies and devDependencies separated.
- Declare a dependency in every package that imports it or calls its binary,
  even when the root manifest already depends on it. Node resolution walks up to
  the repository root, so an undeclared dependency appears to work locally but is
  a phantom dependency: it disappears from pruned installs such as `pnpm deploy`,
  and it hides the package from Turbo's per-package cache key.
- When a dependency is used by more than one package, declare its version once
  in the `catalog:` block of `pnpm-workspace.yaml` and reference it from each
  manifest as `"catalog:"`. Bump the version in the catalog only. Dependencies
  used by a single package keep a literal range in that package.
- Keep packages that declare peer dependencies on each other, such as the
  `@nestjs/*` runtime packages, pinned to one exact version and bump them
  together.
- After any install that re-resolves the lockfile, compare the resolved versions
  in `pnpm-lock.yaml` before and after. A plain `pnpm install` after moving a
  package, or `--lockfile-only` after changing specifiers, can lift transitive
  versions in unrelated packages.

## Code Ownership Rules

- Backend feature logic stays in the owning backend app unless reused by more
  than one app.
- Shared domain types, clients, adapters, and utility packages belong in
  `packages/*`.
- Database access belongs in database packages plus backend services that consume
  those packages.
- UI primitives and shared styles belong in `packages/ui`; app-specific screens
  stay in the frontend app.

## Code Modularity Rules

Decomposition criteria, the anti-over-engineering rules, performance priorities,
and testing proportionality all live in [code-design.md](code-design.md). Load it
for every code change; it is not restated here.

The short version: split by stable domain boundaries rather than arbitrary
fragments, keep public exports explicit, and require every new abstraction to
point at a problem that exists now.

## Documentation Rules

- Add package README notes when introducing a non-obvious convention.
- After any repository change, compare affected docs with the current code,
  package metadata, templates, and config. Update docs in the same change when
  they are stale, incomplete, or contradictory.
- Update `docs/repository/*` when changing architecture, commands, templates,
  env workflow, or quality gates.
- Keep instructions concrete: exact command, exact package, exact path.
- External contract or behavior changes must update the affected
  `docs/integration/` guides, applicable schemas/examples, and compatibility
  notes in the same change. Follow [documentation.md](documentation.md), including
  its rules for publishing integration content through the project MCP server.
