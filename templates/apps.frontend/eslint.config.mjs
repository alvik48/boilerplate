// @ts-check
import { nextConfig } from '@packages/eslint-config/next';

export default [
  {
    // Tool configuration. The shared config gives type information to .ts and
    // .tsx files only, so its type-aware rules cannot run on another .mjs here;
    // it ignores eslint.config.mjs and postcss.config.mjs for the same reason.
    ignores: ['lint-staged.config.mjs'],
  },
  ...nextConfig(import.meta.dirname),
];
