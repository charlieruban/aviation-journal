import premiumData from '../data/premium.json';
import { SITE } from './site';

export const PREMIUM = premiumData;
export type AccessLevel = 'free' | 'registered' | 'premium' | 'corporate';
export const isPaidAccess = (access?: string) => access === 'premium' || access === 'corporate';

type Tier = (typeof PREMIUM.tiers)[number];

/** CTA for a tier: Stripe Payment Link when configured, otherwise a prefilled email enquiry. No fake checkout. */
export function tierCtaHref(tier: Tier): string {
  const links = PREMIUM.stripePaymentLinks as Record<string, string>;
  if (tier.id === 'premium' && links.premiumMonthly) return links.premiumMonthly;
  if (tier.id === 'corporate' && links.corporateYearly) return links.corporateYearly;
  if ('ctaPath' in tier && tier.ctaPath) return tier.ctaPath;
  const subject = encodeURIComponent(`Airways Record ${tier.name} membership enquiry`);
  const body = encodeURIComponent([
    `I am interested in Airways Record ${tier.name} (${tier.priceLabel}${tier.priceNote ? `, ${tier.priceNote}` : ''}).`,
    '',
    'Name:',
    'Organisation (if any):',
    'Email:',
    'Questions:'
  ].join('\n'));
  return `mailto:${SITE.contactEmail}?subject=${subject}&body=${body}`;
}
export const isExternalCta = (href: string) => href.startsWith('https://');
