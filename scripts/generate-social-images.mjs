import sharp from 'sharp';
import { parse } from 'yaml';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARTICLES_DIR = path.join(ROOT, 'src/content/articles');
const PUBLIC_DIR = path.join(ROOT, 'public');
const SOCIAL_DIR = path.join(PUBLIC_DIR, 'social');
const MANIFEST_PATH = path.join(SOCIAL_DIR, '.manifest.json');
export const SOCIAL_WIDTH = 1200;
export const SOCIAL_HEIGHT = 630;

/**
 * X/Facebook/LinkedIn do not reliably render the 500px Wikimedia hero (and
 * never render SVG), so every article gets an own-domain 1200x630 JPEG at
 * /social/<slug>.jpg, generated at build time from its hero image.
 * Wikimedia only serves a fixed set of thumbnail widths; 1280px is one of
 * them (800px/1024px return 400), so prefer that and fall back to the
 * original 500px URL.
 */
export function candidateUrls(src) {
  if (!src || !/^https?:\/\//i.test(src)) return [];
  const urls = [];
  if (src.includes('upload.wikimedia.org') && /\/500px-/.test(src)) {
    urls.push(src.replace('/500px-', '/1280px-'));
  }
  urls.push(src);
  return [...new Set(urls)];
}

export function parseFrontmatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  return parse(match[1]) || {};
}

async function exists(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function toSocialJpeg(input) {
  return sharp(input, { density: 200 })
    .rotate()
    .resize(SOCIAL_WIDTH, SOCIAL_HEIGHT, { fit: 'cover', position: 'centre' })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}

const downloadCache = new Map();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function download(url) {
  if (!downloadCache.has(url)) {
    downloadCache.set(url, (async () => {
      // Wikimedia rate-limits bursts (HTTP 429): retry gently with backoff
      // and honour Retry-After instead of hammering the thumbnail servers.
      let lastError;
      for (let attempt = 0; attempt < 4; attempt += 1) {
        try {
          const response = await fetch(url, {
            headers: {
              'User-Agent': 'AirwaysRecord/1.0 (+https://airwaysrecord.com; social image generation)',
              Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*'
            },
            signal: AbortSignal.timeout(20000),
            redirect: 'follow'
          });
          if (response.status === 429 || response.status === 503) {
            const retryAfter = Math.min(15, Number(response.headers.get('retry-after')) || 0);
            lastError = new Error(`HTTP ${response.status}`);
            await sleep(Math.max(retryAfter * 1000, 1500 * 2 ** attempt));
            continue;
          }
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const type = response.headers.get('content-type') || '';
          if (!type.startsWith('image/')) throw new Error(`Unexpected content-type ${type}`);
          return Buffer.from(await response.arrayBuffer());
        } catch (error) {
          lastError = error;
          if (attempt < 3) await sleep(1000 * 2 ** attempt);
        }
      }
      throw lastError || new Error('Download failed');
    })());
  }
  return downloadCache.get(url);
}

async function heroBuffer(src) {
  if (!src) throw new Error('No hero image');
  if (/^https?:\/\//i.test(src)) {
    let lastError;
    for (const url of candidateUrls(src)) {
      try {
        return await download(url);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error('Download failed');
  }
  const localPath = path.normalize(path.join(PUBLIC_DIR, src.replace(/^\//, '')));
  if (!localPath.startsWith(PUBLIC_DIR + path.sep)) throw new Error('Hero path escapes public/');
  return readFile(localPath);
}

async function main() {
  await mkdir(SOCIAL_DIR, { recursive: true });

  // Branded fallback card (also the site-wide default og:image). Rendered
  // from the existing SVG so X never receives an SVG it cannot display.
  const fallback = await toSocialJpeg(await readFile(path.join(PUBLIC_DIR, 'og-default.svg')));
  await writeFile(path.join(PUBLIC_DIR, 'og-default.jpg'), fallback);

  let manifest = {};
  try {
    manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
  } catch {
    manifest = {};
  }

  const files = (await readdir(ARTICLES_DIR)).filter((name) => name.endsWith('.md'));
  const articles = [];
  for (const file of files) {
    const data = parseFrontmatter(await readFile(path.join(ARTICLES_DIR, file), 'utf8'));
    if (data.slug) articles.push({ slug: data.slug, src: data.image?.src || '' });
  }

  const nextManifest = {};
  let generated = 0;
  let skipped = 0;
  const fallbacks = [];

  async function processArticle(article) {
    const output = path.join(SOCIAL_DIR, `${article.slug}.jpg`);
    const fingerprint = createHash('sha256').update(article.src).digest('hex');
    if (manifest[article.slug] === fingerprint && (await exists(output))) {
      nextManifest[article.slug] = fingerprint;
      skipped += 1;
      return;
    }
    try {
      await writeFile(output, await toSocialJpeg(await heroBuffer(article.src)));
      nextManifest[article.slug] = fingerprint;
      generated += 1;
    } catch (error) {
      // A missing social image must never break publishing: use the branded
      // card so the card still shows an image on X and elsewhere.
      await writeFile(output, fallback);
      fallbacks.push(`${article.slug} (${error.message})`);
    }
  }

  const queue = [...articles];
  const workers = Array.from({ length: 2 }, async () => {
    while (queue.length) await processArticle(queue.shift());
  });
  await Promise.all(workers);

  // Remove social images for deleted/renamed articles.
  const wanted = new Set(articles.map((article) => `${article.slug}.jpg`));
  for (const name of await readdir(SOCIAL_DIR)) {
    if (name.endsWith('.jpg') && !wanted.has(name)) await rm(path.join(SOCIAL_DIR, name));
  }

  await writeFile(MANIFEST_PATH, JSON.stringify(nextManifest, null, 2));
  console.log(
    `Social images: ${articles.length} articles, ${generated} generated, ${skipped} cached, ${fallbacks.length} fallback`
  );
  for (const item of fallbacks) console.warn(`  fallback: ${item}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
