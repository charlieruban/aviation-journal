import test from 'node:test';
import assert from 'node:assert/strict';
import { countWords, isLongFormArticle, validateArticleLength } from '../src/lib/editorial.mjs';

const words = (n, word = 'aviation') => Array.from({ length: n }, () => word).join(' ');
const longBody = [
  words(140, 'opening'), words(140, 'detail'),
  words(140, 'context'), words(130, 'next')
].join('\n\n');
const base = {
  status: 'published', format: 'news', access: 'free',
  publishedAt: '2026-12-31T11:00:00Z', summary: words(90, 'summary')
};

test('long-form fixture body is within 500 to 800 words', () => {
  const count = countWords(longBody);
  assert.ok(count >= 500 && count <= 800, `fixture has ${count} words`);
  assert.deepEqual(validateArticleLength(base, longBody), []);
});

test('new standard news with a short body fails', () => {
  const errors = validateArticleLength(base, 'Short body.');
  assert.ok(errors.some((e) => e.includes('500 to 800')));
});

test('legacy articles keep the 130 to 180 word summary rule', () => {
  const legacy = { ...base, publishedAt: '2026-12-30T10:00:00Z', summary: words(150) };
  assert.equal(isLongFormArticle(legacy), false);
  assert.deepEqual(validateArticleLength(legacy, 'Short legacy body.'), []);
});

test('reviews, reports and Premium pieces are exempt', () => {
  for (const patch of [{ format: 'review' }, { format: 'report' }, { access: 'premium' }]) {
    const data = { ...base, ...patch, summary: words(150) };
    assert.equal(isLongFormArticle(data), false);
    assert.deepEqual(validateArticleLength(data, 'Supplied body.'), []);
  }
});

test('summary must not be repeated in the body', () => {
  const data = { ...base, summary: words(90, 'repeated') };
  const errors = validateArticleLength(data, `${data.summary}\n\n${longBody}`);
  assert.ok(errors.some((e) => e.includes('repeat the summary')));
});

test('section headings are rejected in 500 to 800 word articles', () => {
  const errors = validateArticleLength(base, `## What happened\n\n${longBody}`);
  assert.ok(errors.some((e) => e.includes('must not use section headings')));
});

test('articles before the no-headings cutoff keep their headings', () => {
  const earlier = { ...base, publishedAt: '2026-12-31T10:00:00Z' };
  assert.deepEqual(validateArticleLength(earlier, `## What happened\n\n${longBody}`), []);
});
