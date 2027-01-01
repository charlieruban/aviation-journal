import test from 'node:test';
import assert from 'node:assert/strict';
import { candidateUrls, parseFrontmatter } from '../scripts/generate-social-images.mjs';

test('Wikimedia 500px hero prefers the allowed 1280px thumbnail for social cards', () => {
  const src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/JetBlue.jpg/500px-JetBlue.jpg';
  assert.deepEqual(candidateUrls(src), [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/JetBlue.jpg/1280px-JetBlue.jpg',
    src
  ]);
});

test('non-Wikimedia and local heroes are used as supplied', () => {
  assert.deepEqual(candidateUrls('https://example.com/hero.jpg'), ['https://example.com/hero.jpg']);
  assert.deepEqual(candidateUrls('/images/articles/example.svg'), []);
});

test('article frontmatter slug and hero are parsed for social generation', () => {
  const data = parseFrontmatter('---\nslug: "example-story"\nimage:\n  src: "https://example.com/hero.jpg"\n---\nBody');
  assert.equal(data.slug, 'example-story');
  assert.equal(data.image.src, 'https://example.com/hero.jpg');
});
