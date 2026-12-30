import adsData from '../data/ads.json';
import { SITE } from './site';

export interface AdCreative {
  src: string;
  width: number;
  height: number;
}

export interface AdPlacement {
  enabled: boolean;
  provider: string;
  html: string;
  adsenseSlot: string;
  format: string;
  href?: string;
  alt?: string;
  creatives?: Partial<Record<'desktop' | 'tablet' | 'mobile', AdCreative>>;
}

export const ADS = adsData as unknown as {
  adsenseClientId: string;
  placements: Record<string, AdPlacement>;
};

export function getPlacement(id: string): AdPlacement | undefined {
  return ADS.placements[id];
}

/** A placement only renders when switched on AND it has a real creative. */
export function placementIsLive(id: string): boolean {
  const p = getPlacement(id);
  if (!p || !p.enabled) return false;
  if (p.provider === 'adsense') return Boolean(ADS.adsenseClientId.trim() && p.adsenseSlot.trim());
  if (p.provider === 'custom') {
    return Boolean(p.html.trim() || (p.href && p.creatives && Object.keys(p.creatives).length > 0));
  }
  return false;
}

export const anyAdsLive = Object.keys(ADS.placements).some((id) => placementIsLive(id));
export const analyticsConfigured = Boolean(SITE.gaMeasurementId.trim());
/**
 * Direct (custom) advertisements are served by Airways Record itself with no
 * tracking cookies, so they do not need consent. Consent is only required
 * for analytics or network advertising such as Google AdSense.
 */
export const adsenseLive = Object.keys(ADS.placements).some((id) => {
  const p = getPlacement(id);
  return Boolean(p && p.enabled && p.provider === 'adsense' && ADS.adsenseClientId.trim() && p.adsenseSlot.trim());
});
export const consentRequired = adsenseLive || analyticsConfigured;
