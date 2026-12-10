// @ts-check
//
// The ESLint rule set the pre-commit hook runs inside a workspace package.
//
// lint-staged runs each package's tasks from its own directory. The root fast
// config matches repository-relative paths such as `**/apps/backend*/**`.
// Package configs supply their own file patterns, rules and plugins.
//
// So the hook runs the package's own `eslint.config.mjs`, the one `pnpm lint`
// runs, with type information switched off. That is the split the fast config
// makes: every syntactic rule stays in the hook, and nothing needs a TypeScript
// program or generated artifacts. The type-aware rules run in `pnpm lint`.
//
// The preset comes from the typescript-eslint plugin that the package config
// already loads, because the ESLint plugins are declared in
// @packages/eslint-config alone. A config without that plugin has no type-aware
// rules and is used as it is.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const packageConfigUrl = pathToFileURL(join(process.cwd(), 'eslint.config.mjs')).href;
const { default: packageConfig } = await import(packageConfigUrl);

const disableTypeChecked = packageConfig.find((block) => block.plugins?.['@typescript-eslint'])?.plugins[
  '@typescript-eslint'
].configs['flat/disable-type-checked'];

export default disableTypeChecked ? [...packageConfig, disableTypeChecked] : packageConfig;
