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
export const WIKIMEDIA_WIDTHS = [500, 960, 1280];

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
