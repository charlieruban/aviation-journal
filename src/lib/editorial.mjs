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
// Short paragraphs (Ventus, 2027-01-01): article paragraphs were too long
// and hard to read (Mexico City charges article). Every body paragraph is
// at most 3 sentences, ideally 2, with clear gaps between paragraphs. The
// renderer splits longer paragraphs automatically as a safety net, and the
// validator enforces the rule for articles published from this cutoff.
export const SHORT_PARAGRAPHS_CUTOFF = '2027-01-02T00:00:00Z';
export const MAX_SENTENCES_PER_PARAGRAPH = 3;

const SENTENCE_PROTECT = '\u0001';
export function splitSentences(value = '') {
  let text = String(value).replace(/\s+/g, ' ').trim();
  if (!text) return [];
  const protect = (match) => match.replace(/\./g, SENTENCE_PROTECT);
  text = text
    .replace(/\]\([^)]*\)/g, protect) // markdown link destinations
    .replace(/https?:\/\/[^\s)]+/g, protect) // bare URLs
    .replace(/(\d)\.(\d)/g, `$1${SENTENCE_PROTECT}$2`) // decimals 36.81
    .replace(/\.\.\./g, `${SENTENCE_PROTECT}${SENTENCE_PROTECT}${SENTENCE_PROTECT}`)
    .replace(/\b(?:Mr|Mrs|Ms|Dr|St|vs|approx|etc|No|Fig|Capt|Lt|Col|Gen|Sen|Rep|Gov)\./g, protect)
    .replace(/\b(?:e\.g|i\.e|U\.S|U\.K|U\.S\.A)\./g, protect)
    .replace(/\b[A-Z]\./g, protect); // initials
  const parts = text.match(/[^.!?]+[.!?]+["'\u201d\u2019)\]*]*(?=\s|$)|[^.!?]+$/g) || [text];
  return parts.map((part) => part.trim().split(SENTENCE_PROTECT).join('.')).filter(Boolean);
}

/** Split one long paragraph into short paragraphs of 2 to 3 sentences. */
export function splitParagraph(value = '', maxSentences = MAX_SENTENCES_PER_PARAGRAPH) {
  const sentences = splitSentences(value);
  if (sentences.length <= maxSentences) return sentences.length ? [sentences.join(' ')] : [];
  const paragraphs = [];
  let index = 0;
  while (sentences.length - index > maxSentences) {
    paragraphs.push(sentences.slice(index, index + 2).join(' '));
    index += 2;
  }
  paragraphs.push(sentences.slice(index).join(' '));
  return paragraphs;
}

/** Body paragraphs that break the short-paragraph rule (sentence counts). */
export function longParagraphs(body = '') {
  return String(body).split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk
      && !chunk.startsWith('#')
      && !chunk.startsWith('>')
      && !chunk.startsWith('<figure')
      && !chunk.startsWith('<img')
      && !/^!\[/.test(chunk)
      && !/^[-*]\s/.test(chunk)
      && !/^\*[^*]+\*$/.test(chunk))
    .map((chunk) => splitSentences(chunk.replace(/\n/g, ' ')).length)
    .filter((count) => count > MAX_SENTENCES_PER_PARAGRAPH);
}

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
    if (Date.parse(data.publishedAt) >= Date.parse(SHORT_PARAGRAPHS_CUTOFF)) {
      const long = longParagraphs(body);
      if (long.length > 0) {
        errors.push(`article paragraphs must be short, at most ${MAX_SENTENCES_PER_PARAGRAPH} sentences each (ideally 2) with clear gaps between them; found ${long.length} paragraph(s) with up to ${Math.max(...long)} sentences, split them`);
      }
    }
    const normalise = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (data.summary && normalise(body).includes(normalise(data.summary))) {
      errors.push('long-form article body must not repeat the summary word for word');
    }
  }
  return errors;
}
