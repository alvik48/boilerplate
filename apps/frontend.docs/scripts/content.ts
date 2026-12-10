import type { Document } from '@packages/docs-core';

type ContentDocument = Pick<Document, 'path' | 'sourcePath' | 'id' | 'title' | 'description' | 'markdown'>;

export const contentFiles = (documents: ContentDocument[]) => {
  const files = new Map<string, string>();
  const paths = new Set<string>();

  for (const doc of documents) {
    const slug = doc.path.slice('/docs'.length);
    const file = slug ? slug.slice(1) + (doc.sourcePath.endsWith('/README.md') ? '/index.md' : '.md') : 'index.md';
    const key = `content/${file}`;
    const normalized = key.toLowerCase();

    if (paths.has(normalized)) {
      throw new Error(`Duplicate generated content path: ${key}`);
    }

    paths.add(normalized);
    files.set(
      key,
      `---\n${Object.entries({ id: doc.id, title: doc.title, description: doc.description })
        .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
        .join('\n')}\n---\n\n${doc.markdown.replace(/^# .*\n+/, '')}`,
    );
  }

  return files;
};
