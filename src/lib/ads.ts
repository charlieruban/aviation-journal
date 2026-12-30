import adsData from '../data/ads.json';
import { SITE } from './site';

export interface AdPlacement {
  enabled: boolean;
  provider: string;
  html: string;
  adsenseSlot: string;
  format: string;
}

export const ADS = adsData as {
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
  if (p.provider === 'custom') return Boolean(p.html.trim());
  return false;
}

export const anyAdsLive = Object.keys(ADS.placements).some((id) => placementIsLive(id));
export const analyticsConfigured = Boolean(SITE.gaMeasurementId.trim());
/** Consent banner and non-essential scripts only exist when something needs consent. */
export const consentRequired = anyAdsLive || analyticsConfigured;
