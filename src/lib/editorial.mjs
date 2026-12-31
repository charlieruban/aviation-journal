// Editorial length policy set by Ventus on 2026-12-31.
// Standard news published from this moment is long-form: a 500 to 800 word
// markdown body. Ventus refined this later the same day: 500 to 800 word
// articles flow as paragraphs with clear gaps and images in between, with
// NO section headings. Headings are only for truly long pieces over 800
// words, reports and reviews. Earlier articles keep their original format.
// Reviews, reports and Premium supplied pieces are exempt from the body rule.
export const LONG_FORM_CUTOFF = '2026-12-31T09:30:00Z';
export const LONG_FORM_MIN_WORDS = 500;
export const LONG_FORM_MAX_WORDS = 800;
export const NO_HEADINGS_CUTOFF = '2026-12-31T10:25:00Z';
export const SUMMARY_MIN_WORDS = 60;
export const SUMMARY_MAX_WORDS = 160;
export const LEGACY_SUMMARY_MIN_WORDS = 130;
export const LEGACY_SUMMARY_MAX_WORDS = 180;

export function countWords(value = '') {
  const text = String(value)
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ');
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function isLongFormArticle(data = {}) {
  const published = Date.parse(data.publishedAt);
  return data.status === 'published'
    && (data.format || 'news') === 'news'
    && !['premium', 'corporate'].includes(data.access || 'free')
    && !Number.isNaN(published)
    && published >= Date.parse(LONG_FORM_CUTOFF);
}

export function validateSummaryLength(data = {}) {
  const errors = [];
  const summaryWords = countWords(data.summary);
  if (isLongFormArticle(data)) {
    if (summaryWords < SUMMARY_MIN_WORDS || summaryWords > SUMMARY_MAX_WORDS) {
      errors.push(`summary must be a concise ${SUMMARY_MIN_WORDS} to ${SUMMARY_MAX_WORDS} word introduction for long-form articles, found ${summaryWords}`);
    }
  } else if ((data.format || 'news') === 'news' && !['premium', 'corporate'].includes(data.access || 'free')) {
    if (summaryWords < LEGACY_SUMMARY_MIN_WORDS || summaryWords > LEGACY_SUMMARY_MAX_WORDS) {
      errors.push(`summary must be ${LEGACY_SUMMARY_MIN_WORDS} to ${LEGACY_SUMMARY_MAX_WORDS} words, found ${summaryWords}`);
    }
  }
  return errors;
}

export function validateArticleLength(data = {}, body = '') {
  const errors = [...validateSummaryLength(data)];
  if (isLongFormArticle(data)) {
    const bodyWords = countWords(body);
    if (bodyWords < LONG_FORM_MIN_WORDS || bodyWords > LONG_FORM_MAX_WORDS) {
      errors.push(`long-form article body must be ${LONG_FORM_MIN_WORDS} to ${LONG_FORM_MAX_WORDS} words, found ${bodyWords}`);
    }
    const headings = String(body).match(/^#{1,6}\s+\S/gm) || [];
    if (Date.parse(data.publishedAt) >= Date.parse(NO_HEADINGS_CUTOFF) && headings.length > 0) {
      errors.push('500 to 800 word articles must not use section headings; write flowing paragraphs with clear gaps and images in between (headings only for pieces over 800 words, reports and reviews)');
    }
    const normalise = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (data.summary && normalise(body).includes(normalise(data.summary))) {
      errors.push('long-form article body must not repeat the summary word for word');
    }
  }
  return errors;
}
