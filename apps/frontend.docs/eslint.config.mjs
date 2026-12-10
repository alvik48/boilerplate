import { nextConfig } from '@packages/eslint-config/next';
export default [
  ...nextConfig(import.meta.dirname),
  {
    ignores: [
      '.source/**',
      'generated/**',
      'next.config.mjs',
      // Type information is configured for TS only; match the frontend template.
      'lint-staged.config.mjs',
      'scripts/*.mjs',
      'tests/**/*.mjs',
      'test-results/**',
      'playwright-report/**',
    ],
  },
];
