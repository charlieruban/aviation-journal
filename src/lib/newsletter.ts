import newsletter from '../data/newsletter.json';
import { SITE } from './site';

export const NEWSLETTER = newsletter;
export const newsletterConnected = Boolean(newsletter.enabled && newsletter.formAction);
export const newsletterMailto = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent('Subscribe to Airways Record briefing')}`;
