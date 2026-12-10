// @ts-check
//
// Pre-commit checks, run by `.husky/pre-commit`.
//
// lint-staged checks each staged file against the configuration closest to it,
// runs that configuration's tasks from its own directory, and never merges two
// configurations. Every package with a `format` script therefore has its own
// lint-staged.config.mjs built from `packageTasks` below, so the hook checks a
// package's files the way its own `lint` and `format` scripts do:
//
// - ESLint uses the package's rules and file patterns from its directory.
// - Prettier reads `.prettierignore` from the current directory, so it skips
//   what the package's own file lists, as `pnpm format` does.
//
// This file covers everything else: the root files, `config/`, and the
// packages without a `format` script (`eslint-config`, `typescript-config`,
// the DB template).
import { join, relative } from 'node:path';

const PRETTIER = 'prettier --write';

/**
 * lint-staged splits a command returned by a function task with `string-argv`,
 * not a shell: it drops a pair of quotes and keeps everything between them as
 * written, backslashes included. So a path is wrapped, never escaped.
 *
 * @param {string} path
 */
const quotePath = (path) => {
  if (!path.includes('"')) return `"${path}"`;
  if (!path.includes("'")) return `'${path}'`;
  throw new Error(`lint-staged cannot pass a path with both kinds of quotes: ${path}`);
};

const quote = (/** @type {string[]} */ files) => files.map(quotePath).join(' ');

const PACKAGE_ESLINT = [
  'eslint',
  `--config ${quotePath(join(import.meta.dirname, 'config/eslint.config.hook.mjs'))}`,
  '--no-config-lookup',
  '--no-warn-ignored',
].join(' ');

/** Files ESLint does not read. */
export const formatTasks = {
  '*.{json,md,css,yml,yaml}': PRETTIER,
};

/**
 * The tasks for one workspace package. Prettier formats every staged source
 * file, as `pnpm format` does. ESLint checks only the files the package's `lint`
 * script covers, so the hook cannot reject a file that `pnpm lint` never reads.
 *
 * @param {string} packageDir the package directory, `import.meta.dirname`
 * @param {RegExp | null} linted package-relative paths that `pnpm lint` covers,
 *   kept equal to the `lint` script; null when the package is not linted
 */
export const packageTasks = (packageDir, linted) => ({
  ...formatTasks,
  '*.{ts,tsx,mts,cts,mjs,cjs,js,jsx}': (/** @type {string[]} */ files) => {
    const lintedFiles = linted ? files.filter((file) => linted.test(relative(packageDir, file))) : [];

    return [
      `${PRETTIER} ${quote(files)}`,
      ...(lintedFiles.length > 0 ? [`${PACKAGE_ESLINT} ${quote(lintedFiles)}`] : []),
    ];
  },
});

export default {
  ...formatTasks,
  '*.{ts,tsx,mts,cts,mjs,cjs,js,jsx}': [
    PRETTIER,
    'eslint --config config/eslint.config.fast.mjs --no-config-lookup --no-warn-ignored',
  ],
};
