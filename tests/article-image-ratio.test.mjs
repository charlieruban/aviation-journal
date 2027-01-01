import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const schema = readFileSync(new URL('../src/content.config.ts', import.meta.url), 'utf8');

test('article hero and inline images display at 3:2 cropped to subject', () => {
  assert.match(css, /\.article-shell \.article-image img,[\s\S]*?aspect-ratio:3\/2!important/);
  assert.match(css, /object-fit:cover!important;object-position:var\(--image-focus,center\)/);
  assert.match(css, /\.review-body figure img,/);
  assert.match(css, /\.premium-full-body figure img,/);
});

test('portrait 3:4 is an explicit override only', () => {
  assert.match(css, /figure\.image-portrait img,[\s\S]*?aspect-ratio:3\/4!important/);
  assert.match(schema, /ratio: z\.enum\(\['3:2', '3:4'\]\)\.default\('3:2'\)/);
});

test('wide aircraft fully framed with contain instead of nose/tail crop', () => {
  assert.match(css, /image-fit-contain img\{object-fit:contain!important/);
  assert.match(schema, /fit: z\.enum\(\['cover', 'contain'\]\)\.default\('cover'\)/);
});
