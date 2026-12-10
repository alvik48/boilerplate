# @packages/ui

The shadcn/ui registry primitives of the frontend apps and the design tokens they
share. A registry primitive lives here even when only one app imports it; a
primitive an app wrote itself stays in that app until a second app imports it.

| Export                          | Contents                                                        |
| ------------------------------- | --------------------------------------------------------------- |
| `./components/*`                | One primitive per file: `@packages/ui/components/button`        |
| `./lib/*`                       | `cn` in `@packages/ui/lib/utils`                                |
| `./styles.css`, `./globals.css` | Tailwind CSS import, design tokens, `@theme inline`, base layer |
| `./themes/*`                    | Optional colour themes the token file can import                |

The apps consume the source directly: there is no build. Each app lists the
package in `transpilePackages` in its Next config, imports
`@packages/ui/styles.css` at the top of its `globals.css`, and adds an `@source`
that points at `packages/ui/src`, because Tailwind CSS does not scan
dependencies for class names.

Inside the package, files import each other through package specifiers, never
through relative paths: the package's own exports (`@packages/ui/lib/utils`) or
the `#components/*`, `#hooks/*` and `#lib/*` entries under `imports` in
`package.json`. The shadcn CLI writes the `#` form, resolving the aliases in
`components.json` through those entries, and refuses to add a component while
one of them is missing. Leave its imports as it wrote them. There is no
`./hooks/*` export yet: add it with the first hook that an app imports.

The registry's components now import `cn` from the `cn` package, shadcn's
replacement for `clsx` plus `tailwind-merge`, which the registry now declares as
a dependency. Older ones import the local `cn` from `@packages/ui/lib/utils`.
Both stay until a refresh moves a component to the package.

`components.json` here is the shadcn source of truth. Add or update a primitive
from this folder with the shadcn CLI, then read every file it created or
changed, and run `pnpm lint:fix` here to sort its imports:

```sh
pnpm exec shadcn add <component>
```

The CLI also adds the component's registry dependencies. When one of them, such
as `button`, already exists and differs from the registry, the CLI asks whether
to overwrite it, and `--yes` does not answer that question: run it in a terminal
and answer, or it waits forever. `--dry-run` lists the files and dependencies it
would touch without writing anything.

## Local Adjustments

A refresh through the CLI overwrites these, so re-apply them after one:

- `components/dialog.tsx` adds `DialogBody`, marked by a comment. `DialogContent`
  gets `max-h-[calc(100dvh-2rem)]`, `overflow-y-auto` and the
  `has-data-[slot=dialog-body]:` classes that make it a flex column, and
  `DialogHeader` and `DialogFooter` get `shrink-0`. See
  [frontend.md](../../docs/repository/frontend.md#dialogs).
