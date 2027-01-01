/**
 * Responsive licence-free image variants.
 *
 * Wikimedia only serves an allow-list of thumbnail widths; arbitrary widths
 * such as 640/800/1024 return HTTP 400. 500, 960 and 1280 are allowed and
 * verified, so templates build srcset from those exact sizes. The stored
 * article URL stays the 500px original; variants are derived at render time,
 * which upgrades every existing article without editing content files.
 * Non-Wikimedia (local supplied photos, press images) pass through unchanged.
 * Never derive variants from copyrighted photo sites (Planespotters,
 * JetPhotos): credit is not permission.
 */
import imageDimensions from '../data/image-dimensions.json' with { type: 'json' };

export const WIKIMEDIA_WIDTHS = [500, 960, 1280];

/**
 * Full-frame alignment default (Ventus, 2027-01-01, repeated nose-clip
 * failure): an image wider than its frame must NEVER be cover-cropped,
 * because the crop slices the sides where an aircraft nose/tail sits
 * (Emirates 777-300ER and Japan Airlines A350-1000 noses were cut off).
 * Templates call this instead of trusting authors to remember
 * fit:"contain": explicit fit wins, otherwise known dimensions decide.
 * Article frame is 3:2 (1.5); card/trend frame is 16:9 (1.78).
 * Unknown dimensions fall back to cover here and are caught in the
 * browser by the auto-fit script in src/scripts/site.ts, and for new
 * articles the validator requires width/height so this can decide.
 */
export const ARTICLE_FRAME_RATIO = 1.5;
export const CARD_FRAME_RATIO = 16 / 9;
const FIT_MARGIN = 0.05;

export function knownImageDimensions(src, width, height) {
  if (width && height) return [width, height];
  if (!src) return undefined;
  const clean = String(src).replace(/^\/aviation-journal(?=\/)/, '');
  return imageDimensions[src] || imageDimensions[clean];
}

export function imageFit(src, explicitFit, frameRatio = ARTICLE_FRAME_RATIO, width, height) {
  if (explicitFit === 'contain') return 'contain';
  const dims = knownImageDimensions(src, width, height);
  // Wide beats an explicit cover too: no author choice may crop a
  // nose/tail off again. Cover is only for images that fit the frame.
  if (dims && dims[0] / dims[1] > frameRatio + FIT_MARGIN) return 'contain';
  return 'cover';
}

const WIKIMEDIA_THUMB = /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/.+\/thumb\/.+\/\d+px-[^/]+$/;

export function wikimediaVariant(src, width) {
  if (!src || !WIKIMEDIA_THUMB.test(src)) return src;
  // Encode literal commas so srcset parsing cannot split inside the URL.
  return src.replace(/\/\d+px-/, `/${width}px-`).replace(/,/g, '%2C');
}

export function isWikimediaThumb(src) {
  return Boolean(src && WIKIMEDIA_THUMB.test(src));
}

/**
 * @param {string|undefined} src stored image URL
 * @param {number[]} widths allowed Wikimedia widths to offer
 * @param {number} preferredWidth width used for the plain src fallback
 * @returns {{src: string|undefined, srcSet: string|undefined}}
 */
export function responsiveImage(src, widths = WIKIMEDIA_WIDTHS, preferredWidth = 960) {
  if (!src) return { src: undefined, srcSet: undefined };
  if (!isWikimediaThumb(src)) return { src, srcSet: undefined };
  const offered = [...new Set(widths)].filter((w) => WIKIMEDIA_WIDTHS.includes(w)).sort((a, b) => a - b);
  return {
    src: wikimediaVariant(src, preferredWidth),
    srcSet: offered.map((w) => `${wikimediaVariant(src, w)} ${w}w`).join(', ')
  };
}

export const HERO_SIZES = '(max-width: 560px) calc(100vw - 44px), 744px';
export const INLINE_SIZES = '(max-width: 560px) calc(100vw - 56px), 696px';
export const CARD_SIZES = '(max-width: 560px) calc(100vw - 56px), (max-width: 1023px) 46vw, 380px';
export const FEATURED_CARD_SIZES = '(max-width: 560px) calc(100vw - 56px), (max-width: 1023px) 92vw, 760px';
export const TREND_LEAD_SIZES = '(max-width: 900px) calc(100vw - 32px), 620px';

/** Inline onerror handler: fall back to the article's own-domain social image. */
export function socialImageFallback(slug) {
  const safe = String(slug || '').replace(/[^a-z0-9-]/gi, '');
  return `this.onerror=null;this.removeAttribute('srcset');this.src='/social/${safe}.jpg'`;
}
