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
  assert.match(schema, /fit: z\.enum\(\['cover', 'contain'\]\)\.optional\(\)/);
});

import { imageFit } from '../src/lib/images.mjs';
const validator = readFileSync(new URL('../scripts/validate-content.mjs', import.meta.url), 'utf8');
const siteScript = readFileSync(new URL('../src/scripts/site.ts', import.meta.url), 'utf8');

test('wide aircraft auto-contain by default, even if cover was written', () => {
  // Emirates 777-300ER library image 1920x1100 in a 3:2 frame.
  assert.equal(imageFit('/images/library/airlines/emirates/emirates-boeing-777-300er-aircraft-exterior-46.svg'), 'contain');
  assert.equal(imageFit('/images/library/airlines/emirates/emirates-boeing-777-300er-aircraft-exterior-46.svg', 'cover'), 'contain');
  assert.equal(imageFit('https://example.com/wide.jpg', undefined, 1.5, 1920, 1080), 'contain');
  assert.equal(imageFit('https://example.com/near.jpg', undefined, 1.5, 1500, 1000), 'cover');
  assert.equal(imageFit('https://example.com/card.jpg', undefined, 16 / 9, 1920, 1080), 'cover');
});

test('validator and browser safety net enforce full-frame alignment', () => {
  assert.match(validator, /would cut off the sides \(aircraft nose\/tail\)/);
  assert.match(validator, /Rendered 3:2 crop check is mandatory/);
  assert.match(siteScript, /naturalWidth \/ img\.naturalHeight > frame \+ 0\.05/);
});
