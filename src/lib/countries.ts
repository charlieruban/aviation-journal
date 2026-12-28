import data from '../data/countries.json';
import { slugify } from './site';

export interface Country { name: string; slug: string; popular: boolean }
export const POPULAR_COUNTRIES: string[] = data.popular;
export const COUNTRIES: Country[] = data.countries.map((name) => ({
  name,
  slug: slugify(name),
  popular: POPULAR_COUNTRIES.includes(name)
}));
export const COUNTRY_NAMES = COUNTRIES.map((c) => c.name);
export const countryByName = new Map(COUNTRIES.map((c) => [c.name, c]));
export const countryBySlug = new Map(COUNTRIES.map((c) => [c.slug, c]));
