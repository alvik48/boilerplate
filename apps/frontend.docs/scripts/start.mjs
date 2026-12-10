import { realpath } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Resolve once: a later publication must not redirect the running process's files.
const release = await realpath(path.resolve(import.meta.dirname, '../dist/deploy/current'));
process.chdir(release);
await import(pathToFileURL(path.join(release, 'apps/frontend.docs/server.js')).href);
