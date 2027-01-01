import test from 'node:test';
import assert from 'node:assert/strict';
import { countWords, isLongFormArticle, validateArticleLength, splitSentences, splitParagraph } from '../src/lib/editorial.mjs';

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

test('paragraphs split into at most 3 sentences, decimals kept intact', () => {
  const text = 'One here. Two here at 36.81 dollars. Three here. Four here. Five here. Six here. Seven here.';
  const parts = splitParagraph(text);
  assert.ok(parts.length >= 3);
  for (const part of parts) assert.ok(splitSentences(part).length <= 3, part);
  assert.ok(parts.join(' ').includes('36.81 dollars'));
  assert.deepEqual(splitSentences('U.S. airlines paid. Dr. Smith agreed.'), ['U.S. airlines paid.', 'Dr. Smith agreed.']);
});

test('validator rejects long paragraphs in articles from 2 January 2027', () => {
  const longPara = Array.from({ length: 6 }, (_, i) => `Sentence ${i} ${words(20)}.`).join(' ');
  const body = [longPara, words(200, 'detail'), words(200, 'context')].join('\n\n');
  const errors = validateArticleLength({ ...base, publishedAt: '2027-01-02T10:00:00Z' }, body);
  assert.ok(errors.some((e) => e.includes('at most 3 sentences')), errors.join('; '));
  const shortBody = Array.from({ length: 12 }, () => `${words(25, 'short')}. ${words(25, 'para')}.`).join('\n\n');
  assert.deepEqual(validateArticleLength({ ...base, publishedAt: '2027-01-02T10:00:00Z' }, shortBody), []);
});
