// Runs against dist/, like transactions.test.mjs.

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

// Consumers reach the ESM build through the `import` condition and the CommonJS
// build through `require`, which a NestJS app compiled to CommonJS uses. Construct
// a client from each; the adapter opens no connection until the first query.
void test('the ESM and CommonJS builds both load and create a client', async () => {
  const require = createRequire(import.meta.url);
  const builds = [await import('../dist/esm/src/index.js'), require('../dist/cjs/src/index.js')];

  for (const { createPrismaClient } of builds) {
    assert.equal(typeof createPrismaClient('postgresql://user:pass@127.0.0.1:5432/app').$connect, 'function');
  }
});
