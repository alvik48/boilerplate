import { createMDX } from 'fumadocs-mdx/next';
import path from 'node:path';
const withMDX = createMDX();
export default withMDX({
  output: 'standalone',
  // A catalog bump changes only the lockfile, and a warm Turbopack build cache
  // can keep serving the previous Tailwind CSS version's output. See frontend.md.
  experimental: { turbopackFileSystemCacheForBuild: false },
  outputFileTracingRoot: path.resolve(import.meta.dirname, '../..'),
  transpilePackages: ['@packages/ui'],
  async rewrites() {
    return [
      { source: '/docs.md', destination: '/markdown' },
      { source: '/docs/:slug*.md', destination: '/markdown/:slug*' },
    ];
  },
});
