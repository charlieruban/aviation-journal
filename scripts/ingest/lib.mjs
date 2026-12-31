import countriesData from '../../src/data/countries.json' with { type: 'json' };

export const CATEGORIES = ['Airlines', 'Aircraft', 'Airports', 'Routes', 'Business', 'Safety', 'Technology', 'Cargo', 'Military', 'Analysis', 'Reviews'];
export const PRIORITY_COUNTRIES = countriesData.popular;
const COUNTRY_NAMES = countriesData.countries;

const TRACKING_PARAMS = new Set([
  'utm_source','utm_medium','utm_campaign','utm_term','utm_content','fbclid','gclid','mc_cid','mc_eid','ref','source'
]);

export function normalizeUrl(value) {
  try {
    const url = new URL(value);
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMS.has(key.toLowerCase()) || key.toLowerCase().startsWith('utm_')) {
        url.searchParams.delete(key);
      }
    }
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
    return url.toString();
  } catch {
    return String(value || '').trim();
  }
}

export function slugify(value) {
  return String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90).replace(/-+$/, '');
}

function tokens(value) {
  return new Set(String(value).toLowerCase().replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/).filter((word) => word.length > 2));
}

export function titleSimilarity(a, b) {
  const left = tokens(a);
  const right = tokens(b);
  if (!left.size || !right.size) return 0;
  const shared = [...left].filter((word) => right.has(word)).length;
  return shared / new Set([...left, ...right]).size;
}

export function deduplicateItems(items, threshold = 0.82) {
  const unique = [];
  for (const item of items) {
    const normalizedUrl = normalizeUrl(item.url);
    const existing = unique.find((candidate) =>
      candidate.sources.some((source) => normalizeUrl(source.url) === normalizedUrl) ||
      titleSimilarity(candidate.title, item.title) >= threshold);
    const sourceRef = {
      sourceId: item.sourceId,
      sourceName: item.sourceName,
      title: item.title,
      url: normalizedUrl,
      publishedAt: item.publishedAt || null
    };
    if (existing) {
      if (!existing.sources.some((source) => normalizeUrl(source.url) === normalizedUrl)) {
        existing.sources.push(sourceRef);
      }
      existing.internalNotes.push(`Also found via ${item.sourceName}.`);
      existing.score = Math.max(existing.score || 0, item.score || 0);
    } else {
      unique.push({ ...item, url: normalizedUrl, sources: [sourceRef], internalNotes: [...(item.internalNotes || [])] });
    }
  }
  return unique;
}

const CATEGORY_RULES = [
  ['Routes', ['route', 'nonstop', 'non-stop', 'new service', 'flights between', 'launch flights', 'resume flights', 'suspend flights']],
  ['Airports', ['airport', 'terminal', 'runway', 'gate', 'baggage system', 'security queue']],
  ['Aircraft', ['airbus', 'boeing', 'aircraft', 'a320', 'a321', 'a330', 'a350', 'a380', '737', '747', '777', '787', 'embraer', 'delivery', 'order for']],
  ['Airlines', ['airline', 'passenger', 'crew', 'cabin', 'loyalty', 'fare', 'ticket']]
];

export function suggestCategory(item, source) {
  const text = `${item.title} ${item.excerpt || ''}`.toLowerCase();
  for (const [category, keywords] of CATEGORY_RULES) {
    const matched = keywords.filter((keyword) => text.includes(keyword));
    if (matched.length && (!source?.categories?.length || source.categories.includes(category))) {
      return { category, reason: `Matched ${category} keywords: ${matched.slice(0, 3).join(', ')}.` };
    }
  }
  const fallback = source?.categories?.[0] || 'Airlines';
  return { category: fallback, reason: `No strong keyword match. Used first configured category for ${source?.name || 'source'}.` };
}

const PLACE_COUNTRIES = new Map(Object.entries({
  'new york': 'United States', 'los angeles': 'United States', 'chicago': 'United States', 'atlanta': 'United States',
  'dallas': 'United States', 'denver': 'United States', 'seattle': 'United States', 'miami': 'United States',
  'london': 'United Kingdom', 'heathrow': 'United Kingdom', 'gatwick': 'United Kingdom', 'manchester': 'United Kingdom',
  'edinburgh': 'United Kingdom', 'sydney': 'Australia', 'melbourne': 'Australia', 'brisbane': 'Australia', 'perth': 'Australia',
  'auckland': 'New Zealand', 'wellington': 'New Zealand', 'christchurch': 'New Zealand',
  'toronto': 'Canada', 'vancouver': 'Canada', 'montreal': 'Canada', 'calgary': 'Canada',
  'dublin': 'Ireland', 'cork': 'Ireland', 'shannon': 'Ireland',
  'american': 'United States', 'british': 'United Kingdom', 'australian': 'Australia',
  'canadian': 'Canada', 'irish': 'Ireland'
}));

export function suggestCountries(item) {
  const text = ` ${item.title} ${item.excerpt || ''} `.toLowerCase();
  const found = [];
  const reasons = [];
  for (const country of COUNTRY_NAMES) {
    if (text.includes(country.toLowerCase()) && !found.includes(country)) {
      found.push(country);
      reasons.push(`${country} named in feed metadata.`);
    }
  }
  for (const [place, country] of PLACE_COUNTRIES) {
    if (text.includes(place) && !found.includes(country)) {
      found.push(country);
      reasons.push(`${place} suggests ${country}.`);
    }
  }
  return { countries: found.slice(0, 3), reasons };
}

const KNOWN_AIRLINES = [
  'Delta', 'United Airlines', 'American Airlines', 'British Airways', 'Virgin Atlantic', 'easyJet', 'Ryanair',
  'Qantas', 'Air New Zealand', 'Air Canada', 'Aer Lingus', 'Lufthansa', 'Air France', 'KLM', 'Emirates',
  'Qatar Airways', 'Singapore Airlines', 'Cathay Pacific', 'Japan Airlines', 'ANA', 'Southwest Airlines',
  'Alaska Airlines', 'JetBlue', 'Frontier Airlines', 'Spirit Airlines', 'Turkish Airlines', 'Etihad Airways'
];
const AIRCRAFT_PATTERN = /\b(Airbus A\d{3}(?:neo|XLR|LR)?|Boeing \d{3}(?: MAX)?|A320neo|A321neo|A321XLR|A330neo|A350|A380|737 MAX|787 Dreamliner)\b/i;

export function suggestTags(item, category, countries) {
  const text = `${item.title} ${item.excerpt || ''}`;
  const tags = [category, ...countries];
  const reasons = [`Category tag: ${category}.`, ...countries.map((c) => `Country tag: ${c}.`)];
  for (const airline of KNOWN_AIRLINES) {
    if (text.toLowerCase().includes(airline.toLowerCase()) && !tags.includes(airline)) {
      tags.push(airline);
      reasons.push(`Airline named in feed metadata: ${airline}.`);
      break;
    }
  }
  const aircraft = text.match(AIRCRAFT_PATTERN);
  if (aircraft && tags.length < 5) {
    const label = aircraft[1].replace(/^A(\d)/, 'Airbus A$1');
    if (!tags.includes(label)) {
      tags.push(label);
      reasons.push(`Aircraft type named in feed metadata: ${label}.`);
    }
  }
  return { tags: [...new Set(tags)].slice(0, 5), reasons };
}

export function validateSuggestion({ category, countries, tags }) {
  const errors = [];
  if (!CATEGORIES.includes(category)) errors.push(`Unknown category: ${category}`);
  for (const country of countries) if (!COUNTRY_NAMES.includes(country)) errors.push(`Unknown country: ${country}`);
  if (!Array.isArray(tags) || tags.length > 5) errors.push('Tags must contain no more than 5 tags.');
  if (new Set((tags || []).map((tag) => slugify(tag))).size !== (tags || []).length) errors.push('Duplicate tags are not allowed.');
  return errors;
}

const MINOR_INCIDENT_TERMS = ['emergency landing', 'diverted', 'bird strike', 'smoke in cabin', 'medical emergency', 'rejected takeoff', 'tail strike'];
const MAJOR_TERMS = ['order', 'launch', 'merger', 'bankruptcy', 'strike', 'cancel', 'route', 'airport closure', 'grounded', 'investigation'];

export function filterItem(item, source) {
  const text = `${item.title} ${item.excerpt || ''}`.toLowerCase();
  for (const keyword of source.excludeKeywords || []) {
    if (text.includes(keyword.toLowerCase())) return { keep: false, reason: `Excluded keyword: ${keyword}.` };
  }
  if ((source.includeKeywords || []).length && !source.includeKeywords.some((k) => text.includes(k.toLowerCase()))) {
    return { keep: false, reason: 'No required include keyword matched.' };
  }
  if (source.excludeIndiaDomestic &&
      /(india|indigo|air india|spicejet|akasa)/i.test(text) &&
      /(domestic|internal route|within india)/i.test(text)) {
    return { keep: false, reason: 'India-domestic story excluded by source filter.' };
  }
  if (source.excludeMinorIncidentOnly &&
      MINOR_INCIDENT_TERMS.some((term) => text.includes(term)) &&
      !MAJOR_TERMS.some((term) => text.includes(term))) {
    return { keep: false, reason: 'Minor incident-only story excluded by source filter.' };
  }
  return { keep: true, reason: 'Passed source filters.' };
}

export function scoreItem(item, source, countries) {
  let score = 100 - ((source.priority || 10) * 5);
  for (const country of countries) if (PRIORITY_COUNTRIES.includes(country)) score += 18;
  const text = item.title.toLowerCase();
  for (const term of ['launch', 'order', 'strike', 'cancel', 'closure', 'merger', 'new route', 'grounded']) {
    if (text.includes(term)) score += 6;
  }
  if (KNOWN_AIRLINES.some((airline) => item.title.toLowerCase().includes(airline.toLowerCase()))) score += 8;
  return score;
}

function decodeXml(value = '') {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tagValue(block, names) {
  for (const name of names) {
    const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
    if (match) return decodeXml(match[1]);
    const href = block.match(new RegExp(`<${name}[^>]*href=["']([^"']+)["'][^>]*>`, 'i'));
    if (href) return decodeXml(href[1]);
  }
  return '';
}

export function parseFeed(xml, source) {
  const blocks = [
    ...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi),
    ...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)
  ].map((match) => match[1]);
  return blocks.map((block) => {
    const title = tagValue(block, ['title']);
    const url = tagValue(block, ['link', 'guid', 'id']);
    const publishedRaw = tagValue(block, ['pubDate', 'published', 'updated', 'dc:date']);
    const published = publishedRaw ? new Date(publishedRaw) : null;
    return {
      sourceId: source.id,
      sourceName: source.name,
      title,
      url: normalizeUrl(url),
      publishedAt: published && !Number.isNaN(published.getTime()) ? published.toISOString() : null,
      excerpt: tagValue(block, ['description', 'summary', 'content:encoded']).slice(0, 500)
    };
  }).filter((item) => item.title && item.url);
}

export async function collectDrafts({ sources, fetchFn = fetch, maxTotal = 20, userAgent = 'AviationJournalBot/1.0' }) {
  const collected = [];
  const report = [];
  for (const source of sources) {
    if (!source.enabled) {
      report.push({ source: source.name, status: 'disabled', kept: 0 });
      continue;
    }
    if (!source.rssUrl) {
      report.push({ source: source.name, status: 'skipped-no-verified-rss', kept: 0 });
      continue;
    }
    const response = await fetchFn(source.rssUrl, {
      headers: { 'user-agent': userAgent, accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
      redirect: 'follow'
    });
    if (!response.ok) throw new Error(`${source.name} RSS request failed with HTTP ${response.status}. Stop and review before retrying.`);
    const xml = await response.text();
    const parsed = parseFeed(xml, source);
    const kept = [];
    for (const item of parsed) {
      const filter = filterItem(item, source);
      if (!filter.keep) continue;
      const category = suggestCategory(item, source);
      const countrySuggestion = suggestCountries(item);
      const tagSuggestion = suggestTags(item, category.category, countrySuggestion.countries);
      const errors = validateSuggestion({
        category: category.category,
        countries: countrySuggestion.countries,
        tags: tagSuggestion.tags
      });
      if (errors.length) continue;
      kept.push({
        ...item,
        excerpt: undefined,
        suggestedCategory: category.category,
        suggestedCountries: countrySuggestion.countries,
        suggestedTags: tagSuggestion.tags,
        score: scoreItem(item, source, countrySuggestion.countries),
        internalNotes: [
          filter.reason,
          category.reason,
          ...countrySuggestion.reasons,
          ...tagSuggestion.reasons,
          ...(source.requiresSecondSourceForSeriousClaims
            ? ['Serious claims from this source need official or second-source confirmation.']
            : []),
          'Draft only. Human review required. Do not copy source text or images.'
        ]
      });
    }
    kept.sort((a, b) => (b.score || 0) - (a.score || 0));
    const capped = kept.slice(0, source.maxItemsPerRun || 5);
    collected.push(...capped);
    report.push({ source: source.name, status: 'fetched', kept: capped.length });
  }
  const deduped = deduplicateItems(collected)
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, maxTotal);
  return { drafts: deduped, report };
}

function yamlString(value) {
  return JSON.stringify(String(value ?? ''));
}

export function renderDraft(draft, date = new Date()) {
  const sourceLines = draft.sources.map((source) =>
    `  - sourceName: ${yamlString(source.sourceName)}\n    sourceTitle: ${yamlString(source.title)}\n    sourceUrl: ${yamlString(source.url)}\n    sourcePublishedAt: ${source.publishedAt ? yamlString(source.publishedAt) : 'null'}`).join('\n');
  const list = (values) => values.length ? values.map((v) => `  - ${yamlString(v)}`).join('\n') : '  []';
  return `---
status: "draft"
reviewRequired: true
createdAt: ${yamlString(date.toISOString())}
suggestedCategory: ${yamlString(draft.suggestedCategory)}
suggestedCountries:
${list(draft.suggestedCountries)}
suggestedTags:
${list(draft.suggestedTags)}
sources:
${sourceLines}
---

# Draft review: ${draft.title}

This file is an internal draft lead only. It is not published content and must never be deployed as an article.

## Internal review notes

${draft.internalNotes.map((note) => `- ${note}`).join('\n')}

## Human review checklist

- [ ] Open the original source and check the facts.
- [ ] Confirm serious claims with an official or second source where needed.
- [ ] Write an original title, standfirst, concise 60 to 160 word summary and a 500 to 800 word long-form body as flowing paragraphs with clear gaps and images in between, NO section headings (headings only over 800 words, reports and reviews), covering what happened, background and context, what it means and what happens next inside the paragraphs, in clear UK English with no filler or repetition.
- [ ] Add 3 or 4 key facts and a short why it matters section.
- [ ] Confirm category, countries and 4 or 5 tags.
- [ ] Use only an image with clear reuse rights, alt text, credit and licence.
- [ ] Copy the finished article into src/content/articles using templates/article-template.md.
- [ ] Change status to published only after human approval.
`;
}

export function draftFilename(draft, date = new Date()) {
  const day = date.toISOString().slice(0, 10);
  return `${day}-${slugify(draft.title) || 'aviation-draft'}.md`;
}

export function assertDraftDirectory(directory) {
  const normalized = String(directory).replace(/\\/g, '/');
  if (normalized.includes('src/content/articles') || normalized.endsWith('src/content')) {
    throw new Error('Ingestion drafts must never be written into published article content.');
  }
  return true;
}
