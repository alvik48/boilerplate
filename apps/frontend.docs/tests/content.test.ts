import assert from 'node:assert/strict';
import { test } from 'node:test';

import { contentFiles } from '../scripts/content.js';

const overview = {
  id: 'integration-index',
  path: '/docs/integration',
  sourcePath: 'docs/integration/README.md',
  title: 'Integration',
  description: 'Integration workflows',
  markdown: '# Integration\n\nRead the workflows.\n',
};

void test('derived document files preserve the index and ordinary page content', () => {
  const files = contentFiles([
    overview,
    { ...overview, id: 'users', path: '/docs/integration/users', sourcePath: 'docs/integration/users.md' },
  ]);

  assert.deepEqual([...files.keys()], ['content/integration/index.md', 'content/integration/users.md']);
  assert(files.get('content/integration/index.md')?.includes('id: "integration-index"'));
  assert(files.get('content/integration/index.md')?.includes('Read the workflows.'));
});

for (const name of ['index', 'INDEX']) {
  void test(`${name}.md cannot overwrite the derived README homepage`, () => {
    assert.throws(
      () =>
        contentFiles([
          overview,
          {
            ...overview,
            id: 'another-page',
            path: `/docs/integration/${name}`,
            sourcePath: `docs/integration/${name}.md`,
          },
        ]),
      /Duplicate generated content path: content\/integration\/index\.md/i,
    );
  });
}
