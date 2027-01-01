import { readdir, readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import countriesData from '../src/data/countries.json' with { type: 'json' };
import sourcesData from '../src/data/sources.json' with { type: 'json' };
import { validateArticleLength } from '../src/lib/editorial.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const articlesDir = path.join(root, 'src/content/articles');
const categories = ['Airlines', 'Aircraft', 'Airports', 'Routes', 'Business', 'Safety', 'Technology', 'Cargo', 'Military', 'Analysis', 'Reviews'];
const countries = new Set(countriesData.countries);
const errors = [];
const fail = (file, message) => errors.push(`${file}: ${message}`);
const wordCount = (value = '') => String(value).trim().split(/\s+/).filter(Boolean).length;
const slugify = (value) => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const sourceNames = sourcesData.sources.map((s) => s.name);
if (sourceNames.length < 7 || new Set(sourceNames).size !== sourceNames.length) {
  errors.push('src/data/sources.json: sources must be unique and include at least the original seven.');
}
for (const source of sourcesData.sources) {
  if (source.enabled && !source.rssUrl) {
    errors.push(`src/data/sources.json: ${source.name} is enabled but has no verified RSS URL.`);
  }
  if (!Number.isInteger(source.maxItemsPerRun) || source.maxItemsPerRun < 1) {
    errors.push(`src/data/sources.json: ${source.name} needs a positive maxItemsPerRun cap.`);
  }
}

let files = [];
try {
  files = (await readdir(articlesDir)).filter((f) => f.endsWith('.md')).sort();
} catch {
  errors.push('src/content/articles: directory is missing.');
}

const seenSlugs = new Map();
const tagSpellings = new Map();

for (const file of files) {
  const fullPath = path.join(articlesDir, file);
  const text = await readFile(fullPath, 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) { fail(file, 'missing YAML frontmatter'); continue; }
  let data;
  try { data = parse(match[1]) || {}; } catch (error) { fail(file, `invalid YAML: ${error.message}`); continue; }
  const body = match[2].trim();

  for (const field of ['title','slug','standfirst','summary','keyFacts','whyItMatters','category','countries','tags','publishedAt','author','status']) {
    if (data[field] === undefined || data[field] === '') fail(file, `missing ${field}`);
  }
  if (!body) fail(file, 'missing article body');
  if (!String(data.author || '').trim()) fail(file, 'author is required');
  if (!categories.includes(data.category)) fail(file, `unknown category ${data.category}`);
  if (!['draft','published','sample'].includes(data.status)) fail(file, `unknown status ${data.status}`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug || '')) fail(file, 'slug must use lowercase letters, numbers and hyphens');
  if (file.replace(/\.md$/, '') !== data.slug) fail(file, 'filename must match slug');
  if (seenSlugs.has(data.slug)) fail(file, `duplicate slug also used by ${seenSlugs.get(data.slug)}`);
  seenSlugs.set(data.slug, file);

  for (const message of validateArticleLength(data, body)) fail(file, message);
  if (!Array.isArray(data.keyFacts) || data.keyFacts.length < 3 || data.keyFacts.length > 4) {
    fail(file, 'keyFacts must contain 3 or 4 facts');
  }
  if (!Array.isArray(data.countries) || data.countries.length === 0) fail(file, 'countries must contain at least one country');
  for (const country of data.countries || []) {
    if (!countries.has(country)) fail(file, `unknown country ${country}`);
  }
  if (!Array.isArray(data.tags) || data.tags.length < 4 || data.tags.length > 5) {
    fail(file, 'tags must contain 4 or 5 tags');
  }
  const localTags = new Set();
  for (const tag of data.tags || []) {
    const key = slugify(tag);
    if (localTags.has(key)) fail(file, `duplicate tag ${tag}`);
    localTags.add(key);
    if (tagSpellings.has(key) && tagSpellings.get(key) !== tag) {
      fail(file, `duplicate tag spelling: ${tag} conflicts with ${tagSpellings.get(key)}`);
    }
    tagSpellings.set(key, tag);
  }
  if (!(data.tags || []).includes(data.category)) fail(file, 'tags should include the category tag');
  if (!(data.countries || []).some((country) => (data.tags || []).includes(country))) {
    fail(file, 'tags should include at least one country tag');
  }

  for (const field of ['publishedAt','updatedAt','sourcePublishedAt']) {
    if (data[field] && Number.isNaN(Date.parse(data[field]))) fail(file, `${field} is not a valid date`);
  }
  if (data.status === 'published') {
    if (!String(data.sourceName || '').trim()) fail(file, 'published article is missing sourceName');
    try {
      const url = new URL(data.sourceUrl);
      if (url.protocol !== 'https:') fail(file, 'sourceUrl must use HTTPS');
    } catch { fail(file, 'published article is missing a valid sourceUrl'); }
    if (/sample story/i.test(data.title || '') || /sample/i.test(data.sourceName || '')) {
      fail(file, 'sample content must not be marked as real published news');
    }
  }
  if (data.status === 'sample' && !/sample story/i.test(data.title || '')) {
    fail(file, 'sample article title must include Sample story');
  }
  if (data.access !== undefined && !['free','registered','premium','corporate'].includes(data.access)) fail(file, `unknown access level ${data.access}`);
  if (data.sponsored && !String(data.sponsorName || '').trim()) fail(file, 'sponsored article is missing sponsorName');
  for (const product of data.affiliateProducts || []) {
    if (!String(product.name || '').trim() || !String(product.description || '').trim()) fail(file, 'affiliate product needs name and description');
    try { if (new URL(product.url).protocol !== 'https:') fail(file, 'affiliate product URL must use HTTPS'); }
    catch { fail(file, 'affiliate product has an invalid URL'); }
  }
  if (data.image) {
    for (const field of ['src','alt','credit','licence']) {
      if (!String(data.image[field] || '').trim()) fail(file, `image is missing ${field}`);
    }
    if (data.image.ratio !== undefined && !['3:2','3:4'].includes(data.image.ratio)) fail(file, `image ratio must be 3:2 (default) or 3:4 (portrait, only when Ventus asks), got ${data.image.ratio}`);
    if (String(data.image.src || '').startsWith('/')) {
      try { await access(path.join(root, 'public', String(data.image.src).replace(/^\//, ''))); }
      catch { fail(file, `local image file is missing from public/: ${data.image.src} (push the image file with the article)`); }
    }
    if (data.image.fit !== undefined && !['cover','contain'].includes(data.image.fit)) fail(file, `image fit must be cover (default) or contain (wide aircraft nose-to-tail fully framed), got ${data.image.fit}`);
    if (data.image.focus !== undefined && !/^(left|center|right|\d{1,3}%)(\s+(top|center|bottom|\d{1,3}%))?$/.test(String(data.image.focus))) fail(file, `image focus must be a CSS object-position such as "center 30%", got ${data.image.focus}`);
  }
  const copy = [data.title, data.standfirst, data.summary, data.whyItMatters, ...(data.keyFacts || []), body].join(' ');
  if (copy.includes('\u2014')) fail(file, 'article copy must not contain em dashes');
  if (/\bjet\b/i.test(copy)) fail(file, 'use aircraft or plane, not jet as a noun');
  const bareFlight = copy.match(/\b[A-Z]{2}\s?\d{3,4}\b/);
  if (bareFlight) fail(file, `possible bare flight number found: ${bareFlight[0]}. Always include the airline name and review manually.`);
}

if (errors.length) {
  console.error('Content validation failed:\n');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`Content validation passed for ${files.length} article file(s) and ${sourcesData.sources.length} configured sources.`);
