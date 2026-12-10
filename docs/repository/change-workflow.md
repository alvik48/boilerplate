---
id: repository-change-workflow
title: 'Change Workflow'
description: 'Change Workflow for contributors working in this monorepo.'
type: guide
audience: [developer, agent]
---

# Change Workflow

Use this workflow when updating or extending existing code.

## Temporary Implementation Plans

- When a task needs a file-based plan, use `.agents/plans/<task-slug>.md` from the
  repository root. Create the directory on demand; simple tasks do not require a
  plan file.
- Use a descriptive, unique kebab-case task slug. Keep one plan per task and load
  only the relevant plan when continuing work. Check `.agents/plans/` for an
  existing plan on the same task before writing a new one.
- A session working in a Git worktree reads and writes plans in the main
  checkout by absolute path: the worktree has no copy of the ignored directory.
- Record the scope, implementation steps, validation criteria, and current
  progress. Update completed steps, outstanding work, and relevant decisions as
  implementation proceeds so another session can resume the task.
- Treat plans as temporary working material. `.agents/plans/` is ignored by Git;
  do not commit plans or store them in `docs/`. Git does not transfer these local
  files to other clones or worktrees.
- Permanent documentation must remain useful without plan files. Link to these
  lifecycle rules when needed, never to individual temporary plans. Exclude plans
  from published documentation, search indexes, AI exports, and project MCP
  documentation resources.
- After implementation and validation, document the resulting architecture,
  contracts, and relevant decision rationale in the appropriate permanent docs.
  Then delete that task's plan. Keep unfinished plans available for resumption;
  do not archive completed plans in the repository or delete unrelated plans.

## 1. Understand The Current State

Before editing anything, state three things in the response:

1. **Documents loaded** — the baseline (`development-rules.md`,
   `code-design.md`, `quality.md`) plus the rows matching the task and the paths
   it touches.
2. **Skills loaded** — or explicitly none, and why.
3. **The owning app or package, and the boundary the change belongs to.**

This is what makes rule loading observable rather than assumed. An agent that
cannot name the documents it read has not read them. Links are not followed
automatically — nested instruction files must actually be opened.

- Read the root [README.md](../../README.md) and the relevant
  `docs/repository/*.md`
  files. See the [task matrix and path-based routing](README.md#path-based-routing).
- Inspect the package's `package.json`, tsconfig, ESLint config, README, and
  nearby source files.
- Check whether the same pattern already exists in another app or package.
- Check the worktree before editing so unrelated user changes are not reverted.
  Other agent sessions may edit the same checkout at the same time: an error in a
  file outside your change is usually theirs, mid-edit. Leave it alone.

## 2. Choose The Right Boundary

- App-only behavior stays in `apps/*`.
- Reusable behavior moves to `packages/*`.
- Prisma schema, migrations, and DB client helpers stay in DB packages.
- Shared UI moves to `packages/ui`.
- Tooling defaults move to `packages/eslint-config`,
  `packages/typescript-config`, or templates.

## 3. Update Code Conservatively

- Match local style before introducing a new abstraction.
- Keep public exports explicit.
- Declare new workspace dependencies with `workspace:*`.
- Update templates when changing a pattern that new packages should inherit.
- Update env examples when adding required configuration.
- Do not hand-edit generated files; run the generator.

## 4. Validate Locally

Use focused checks first, through Turbo so each task's dependencies (generated
contracts, Prisma clients, dependency builds) run before it:

```sh
pnpm exec turbo run lint typecheck test build --filter=<package>
```

Then run broader checks when the change touches shared packages or multiple
apps:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Before handing the change over, run the whole gate once:

```sh
pnpm verify
```

For frontend UI changes, run the app and verify in a browser. For database
changes, run Prisma format/generate and the relevant migration command.

## 5. Update Documentation

After any repository change, compare affected docs against the current code,
config, templates, and package metadata. Update docs in the same change whenever
they are stale, incomplete, or contradictory.

Pay special attention when you alter:

- Directory or package naming conventions.
- Root or package scripts.
- Template behavior.
- Env variables.
- Database workflow.
- Shared config packages.
- Public package exports.
- External APIs, events, webhooks, MCP capabilities, SDKs, file formats, and
  consumer-visible workflow or compatibility behavior.

For external impact, follow [documentation.md](documentation.md): update affected
`docs/integration/` guides together with schemas, examples, and migration notes.
Regenerate and verify the references,
search, Markdown exports, and project MCP content from the same revision. Record
the reason when a code change has no external documentation impact.

## 6. Report Results

When finishing, report:

- Files or packages changed.
- Commands run and whether they passed, `pnpm verify` included.
- Any skipped verification and why.
- Any follow-up risk, especially migrations, env variables, or generated output.

## Documentation Release Validation

Run `pnpm docs:check` for every docs or external contract change, then relevant
browser/MCP tests. Root `docs/` changes must schedule this graph even when CI uses
package-based affected selection. Guides, references, search and MCP are generated
from the same revision; deploy and roll back their complete artifact together.
