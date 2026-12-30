import config from '../../site.config.json';

export const SITE = config;
export const NAV = [
  { name: 'Latest News', path: '/' },
  { name: 'Airlines', path: '/airlines/' },
  { name: 'Aircraft', path: '/aircraft/' },
  { name: 'Airports', path: '/airports/' },
  { name: 'Fleet', path: '/fleet/' },
  { name: 'Routes', path: '/routes/' },
  { name: 'Business', path: '/business/' },
  { name: 'Safety', path: '/safety/' },
  { name: 'Technology', path: '/technology/' },
  { name: 'Cargo', path: '/cargo/' },
  { name: 'Military', path: '/military/' },
  { name: 'Analysis', path: '/analysis/' },
  { name: 'Reviews', path: '/reviews/' }
] as const;
export const CATEGORIES = ['Airlines', 'Aircraft', 'Airports', 'Routes', 'Business', 'Safety', 'Technology', 'Cargo', 'Military', 'Analysis', 'Reviews'] as const;
export type Category = (typeof CATEGORIES)[number];

export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\//, '');
  return `${cleanBase}${cleanPath}`;
}

export function absoluteUrl(path: string, site: URL | undefined): string {
  const origin = site?.toString() || SITE.siteUrl;
  return new URL(withBase(path), origin).toString();
}

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
