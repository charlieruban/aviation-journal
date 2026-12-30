import newsletter from '../data/newsletter.json';

export const NEWSLETTER = newsletter;
export const newsletterConnected = Boolean(
  newsletter.enabled && (newsletter.landingPageUrl || newsletter.formAction),
);
