export const WIKIMEDIA_WIDTHS: number[];
export const HERO_SIZES: string;
export const INLINE_SIZES: string;
export const CARD_SIZES: string;
export const FEATURED_CARD_SIZES: string;
export const TREND_LEAD_SIZES: string;
export function wikimediaVariant(src: string | undefined, width: number): string | undefined;
export function isWikimediaThumb(src: string | undefined): boolean;
export function responsiveImage(
  src: string | undefined,
  widths?: number[],
  preferredWidth?: number
): { src: string | undefined; srcSet: string | undefined };
export function socialImageFallback(slug: string): string;
export const ARTICLE_FRAME_RATIO: number;
export const CARD_FRAME_RATIO: number;
export function knownImageDimensions(src: string | undefined, width?: number, height?: number): [number, number] | undefined;
export function imageFit(src: string | undefined, explicitFit?: 'cover' | 'contain', frameRatio?: number, width?: number, height?: number): 'cover' | 'contain';
