import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@packages/ui'],
  // A catalog bump changes only the lockfile, and a warm Turbopack build cache
  // can keep serving the previous Tailwind CSS version's output. See frontend.md.
  experimental: { turbopackFileSystemCacheForBuild: false },
};

export default nextConfig;
