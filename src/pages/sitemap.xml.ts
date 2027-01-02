import type { APIRoute } from 'astro';
import { getPublishedArticles, articlePath, escapeXml, isListingTag } from '../lib/articles';
import { COUNTRIES } from '../lib/countries';
import { CATEGORIES, absoluteUrl, slugify } from '../lib/site';
import { ENTITIES, entityPath } from '../lib/entities';
import fleetData from '../data/fleet.json';

export const GET: APIRoute = async ({ site }) => {
  const articles = await getPublishedArticles();
  const urls = new Map<string, { lastmod?: string; image?: string; imageTitle?: string }>();
  const add = (path: string, lastmod?: Date, image?: string, imageTitle?: string) => urls.set(path, { lastmod: lastmod?.toISOString(), image, imageTitle });
  add('/', articles[0] ? (articles[0].data.updatedAt || articles[0].data.publishedAt) : undefined);
  for (const path of ['/about/', '/our-team/', '/careers/', '/media-kit/', '/press/', '/archive/', '/cookies/', '/editorial-policy/', '/contact/', '/privacy/', '/terms/', '/corrections/', '/advertise/', '/premium/', '/newsletter/', '/fleet/', '/companies/', '/live/middle-east/']) add(path);
  if (articles.length > 0) add('/countries/');
  for (const category of CATEGORIES) {
    const items = articles.filter((a) => a.data.category === category);
    if (items.length) add(`/${slugify(category)}/`, items[0].data.updatedAt || items[0].data.publishedAt);
  }
  for (const country of COUNTRIES) {
    const items = articles.filter((a) => a.data.countries.includes(country.name));
    if (items.length) add(`/countries/${country.slug}/`, items[0].data.updatedAt || items[0].data.publishedAt);
  }
  const tags = new Set<string>();
  for (const article of articles) {
    add(articlePath(article), article.data.updatedAt || article.data.publishedAt, article.data.image?.src, article.data.title);
    for (const tag of article.data.tags) if (isListingTag(tag)) tags.add(slugify(tag));
  }
  for (const tag of tags) add(`/tags/${tag}/`);
  for (const entity of ENTITIES) add(entityPath(entity));
  for (const airline of fleetData as { slug: string; lastUpdated?: string }[]) add(`/fleet/${airline.slug}/`, airline.lastUpdated ? new Date(airline.lastUpdated) : undefined);
  const body = [...urls.entries()].map(([path, entry]) => `<url><loc>${escapeXml(absoluteUrl(path, site))}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''}${entry.image ? `<image:image><image:loc>${escapeXml(entry.image.startsWith('http') ? entry.image : absoluteUrl(entry.image, site))}</image:loc><image:title>${escapeXml(entry.imageTitle || '')}</image:title></image:image>` : ''}</url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
