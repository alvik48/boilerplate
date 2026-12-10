import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { cp, mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { packageDocumentation } from '../scripts/package.mjs';

const stop = async (child) => {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  child.kill('SIGTERM');
  await exited;
};

const fixture = async (t) => {
  const appRoot = await realpath(await mkdtemp(path.join(tmpdir(), 'docs-package-')));
  const children = [];
  t.after(async () => {
    for (const child of children) await stop(child);
    await rm(appRoot, { recursive: true, force: true });
  });
  await mkdir(path.join(appRoot, '.next/standalone/apps/frontend.docs'), { recursive: true });
  await mkdir(path.join(appRoot, '.next/static'), { recursive: true });
  await mkdir(path.join(appRoot, 'public'), { recursive: true });
  await mkdir(path.join(appRoot, 'scripts'), { recursive: true });
  await cp(new URL('../scripts/start.mjs', import.meta.url), path.join(appRoot, 'scripts/start.mjs'));
  await writeFile(
    path.join(appRoot, '.next/standalone/apps/frontend.docs/server.js'),
    `const fs=require('node:fs'),path=require('node:path');
const report=()=>({version:fs.readFileSync(path.join(__dirname,'version.txt'),'utf8'),style:fs.readFileSync(path.join(__dirname,'.next/static/version.css'),'utf8'),asset:fs.readFileSync(path.join(__dirname,'public/version.txt'),'utf8'),cwd:process.cwd()});
process.on('message',()=>process.send(report()));
process.send(report());\n`,
  );
  const writeVersion = async (version) => {
    await writeFile(path.join(appRoot, '.next/standalone/apps/frontend.docs/version.txt'), version);
    await writeFile(path.join(appRoot, '.next/static/version.css'), version);
    await writeFile(path.join(appRoot, 'public/version.txt'), version);
  };
  const launch = async () => {
    const child = fork(path.join(appRoot, 'scripts/start.mjs'), { cwd: appRoot, silent: true, execArgv: [] });
    children.push(child);
    const [ready] = await once(child, 'message', { signal: AbortSignal.timeout(5000) });
    return { child, ready };
  };
  return { appRoot, writeVersion, launch };
};

test('publication keeps a running process on its immutable release', { timeout: 15000 }, async (t) => {
  const { appRoot, writeVersion, launch } = await fixture(t);
  const legacy = path.join(appRoot, 'dist/deploy/legacy.txt');
  await mkdir(path.dirname(legacy), { recursive: true });
  await writeFile(legacy, 'Do not replace existing deployment files');
  await writeVersion('first');
  const first = await packageDocumentation(appRoot);
  const old = await launch();
  await writeVersion('second');
  const second = await packageDocumentation(appRoot);
  assert.notEqual(first.release, second.release);
  assert.equal(await realpath(second.current), second.release);
  assert.equal(await readFile(legacy, 'utf8'), 'Do not replace existing deployment files');
  const reply = once(old.child, 'message', { signal: AbortSignal.timeout(5000) });
  old.child.send('read');
  assert.deepEqual((await reply)[0], { version: 'first', style: 'first', asset: 'first', cwd: first.release });
  const current = await launch();
  assert.deepEqual(current.ready, { version: 'second', style: 'second', asset: 'second', cwd: second.release });
});

test('a failed package leaves the active release and pointer unchanged', async (t) => {
  const { appRoot, writeVersion } = await fixture(t);
  await writeVersion('active');
  const active = await packageDocumentation(appRoot);
  await rm(path.join(appRoot, '.next/static'), { recursive: true });
  await assert.rejects(packageDocumentation(appRoot), { code: 'ENOENT' });
  assert.equal(await realpath(active.current), active.release);
  assert.equal(await readFile(path.join(active.release, 'apps/frontend.docs/version.txt'), 'utf8'), 'active');
  assert.deepEqual(await readdir(path.join(appRoot, 'dist/deploy/releases')), [path.basename(active.release)]);
});

test('packaging refuses to delete a directory occupying the current pointer', async (t) => {
  const { appRoot } = await fixture(t);
  const marker = path.join(appRoot, 'dist/deploy/current/owned.txt');
  await mkdir(path.dirname(marker), { recursive: true });
  await writeFile(marker, 'Existing data');
  await assert.rejects(packageDocumentation(appRoot), /current path must be a symlink/);
  assert.equal(await readFile(marker, 'utf8'), 'Existing data');
});
