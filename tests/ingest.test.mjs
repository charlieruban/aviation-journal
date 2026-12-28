import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertDraftDirectory,
  collectDrafts,
  deduplicateItems,
  normalizeUrl,
  parseFeed,
  renderDraft,
  titleSimilarity,
  validateSuggestion
} from '../scripts/ingest/lib.mjs';
import sourcesData from '../src/data/sources.json' with { type: 'json' };

const source = {
  id: 'test-source', name: 'Test Source', enabled: true, priority: 1,
  rssUrl: 'https://example.com/feed/', maxItemsPerRun: 5,
  categories: ['Airlines', 'Airports', 'Aircraft', 'Routes'],
  includeKeywords: [], excludeKeywords: []
};

test('normalises URLs and removes tracking parameters', () => {
  assert.equal(
    normalizeUrl('https://www.example.com/story/?utm_source=x&id=7#top'),
    'https://example.com/story?id=7'
  );
});

test('deduplicates by URL and merges source links', () => {
  const items = deduplicateItems([
    { title: 'Delta opens a new route from New York', url: 'https://example.com/a?utm_source=x', sourceId: 'a', sourceName: 'A', internalNotes: [] },
    { title: 'Delta opens new route from New York', url: 'https://example.com/a', sourceId: 'b', sourceName: 'B', internalNotes: [] }
  ]);
  assert.equal(items.length, 1);
  assert.equal(items[0].sources.length, 1);
});

test('deduplicates similar titles from several sources into one draft lead', () => {
  const items = deduplicateItems([
    { title: 'British Airways announces new London to Sydney route', url: 'https://example.com/one', sourceId: 'a', sourceName: 'A', internalNotes: [] },
    { title: 'British Airways announces new London Sydney route', url: 'https://example.org/two', sourceId: 'b', sourceName: 'B', internalNotes: [] }
  ]);
  assert.ok(titleSimilarity(items[0].title, 'British Airways announces new London Sydney route') > 0.7);
  assert.equal(items.length, 1);
  assert.equal(items[0].sources.length, 2);
});

test('validates category, country and tag limits', () => {
  assert.deepEqual(validateSuggestion({ category: 'Airlines', countries: ['United States'], tags: ['Airlines', 'United States'] }), []);
  assert.ok(validateSuggestion({ category: 'Safety', countries: ['United States'], tags: [] }).length > 0);
  assert.ok(validateSuggestion({ category: 'Airlines', countries: ['Atlantis'], tags: [] }).length > 0);
  assert.ok(validateSuggestion({ category: 'Airlines', countries: [], tags: ['1','2','3','4','5','6'] }).length > 0);
});

test('disabled sources make no network requests', async () => {
  let calls = 0;
  const result = await collectDrafts({
    sources: sourcesData.sources,
    fetchFn: async () => { calls += 1; throw new Error('network should not be called'); }
  });
  assert.equal(calls, 0);
  assert.equal(result.drafts.length, 0);
  assert.ok(result.report.every((row) => row.status === 'disabled'));
});

test('enabled source creates draft metadata only, never published content', async () => {
  const xml = `<?xml version="1.0"?><rss><channel><item>
    <title>Delta announces new route from New York to London</title>
    <link>https://example.com/story?utm_campaign=test</link>
    <pubDate>Mon, 28 Dec 2026 08:00:00 GMT</pubDate>
    <description>Short feed excerpt used only in memory for suggestions.</description>
  </item></channel></rss>`;
  const result = await collectDrafts({
    sources: [source],
    fetchFn: async () => ({ ok: true, status: 200, text: async () => xml })
  });
  assert.equal(result.drafts.length, 1);
  assert.equal(result.drafts[0].excerpt, undefined);
  const draft = renderDraft(result.drafts[0], new Date('2026-12-28T09:00:00Z'));
  assert.match(draft, /status: "draft"/);
  assert.match(draft, /reviewRequired: true/);
  assert.doesNotMatch(draft, /Short feed excerpt/);
  assert.doesNotMatch(draft, /status: "published"/);
});

test('draft directory cannot be the published article directory', () => {
  assert.equal(assertDraftDirectory('drafts'), true);
  assert.throws(() => assertDraftDirectory('src/content/articles'));
});

test('parses RSS metadata and excerpts', () => {
  const items = parseFeed('<rss><channel><item><title>Airport update</title><link>https://example.com/a</link><description>Excerpt</description></item></channel></rss>', source);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Airport update');
});

test('configured sources are exactly seven and all start disabled', () => {
  assert.equal(sourcesData.sources.length, 7);
  assert.ok(sourcesData.sources.every((item) => item.enabled === false));
  assert.equal(sourcesData.ingestion.enabled, false);
});
