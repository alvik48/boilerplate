import { randomUUID } from 'node:crypto';
import { cp, lstat, mkdir, mkdtemp, rename, rm, symlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** @param {string} appRoot */
export const packageDocumentation = async (appRoot) => {
  const output = path.join(appRoot, 'dist/deploy');
  const current = path.join(output, 'current');
  const existing = await lstat(current).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  });
  if (existing && !existing.isSymbolicLink()) {
    throw new Error('The documentation current path must be a symlink; existing data was left untouched.');
  }

  const releases = path.join(output, 'releases');
  await mkdir(releases, { recursive: true });
  const id = randomUUID();
  const stage = await mkdtemp(path.join(releases, '.stage-'));
  const release = path.join(releases, id);
  const pointer = path.join(output, `.current-${id}`);
  let finalized = false;
  let published = false;
  try {
    await cp(path.join(appRoot, '.next/standalone'), stage, { recursive: true, verbatimSymlinks: true });
    await cp(path.join(appRoot, '.next/static'), path.join(stage, 'apps/frontend.docs/.next/static'), {
      recursive: true,
    });
    await cp(path.join(appRoot, 'public'), path.join(stage, 'apps/frontend.docs/public'), { recursive: true });
    await rename(stage, release);
    finalized = true;
    await symlink(path.join('releases', id), pointer, 'dir');
    await rename(pointer, current);
    published = true;
    return { current, release };
  } catch (error) {
    // Only this invocation's unpublished files are disposable. Keep every old release.
    await Promise.allSettled([
      rm(stage, { recursive: true, force: true }),
      rm(pointer, { force: true }),
      ...(finalized && !published ? [rm(release, { recursive: true, force: true })] : []),
    ]);
    throw error;
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { current, release } = await packageDocumentation(path.resolve(import.meta.dirname, '..'));
  console.log(`Standalone release: ${release}\nCurrent documentation: ${current}`);
}
