import type { APIRoute } from 'astro';
import { getPublishedArticles, articlePath, escapeXml, isListingTag } from '../lib/articles';
import { COUNTRIES } from '../lib/countries';
import { CATEGORIES, absoluteUrl, slugify } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const articles = await getPublishedArticles();
  const urls = new Map<string, string | undefined>();
  const add = (path: string, lastmod?: Date) => urls.set(path, lastmod?.toISOString());
  add('/');
  for (const path of ['/about/', '/contact/', '/privacy/', '/terms/', '/corrections/', '/sources/']) add(path);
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
    add(articlePath(article), article.data.updatedAt || article.data.publishedAt);
    for (const tag of article.data.tags) if (isListingTag(tag)) tags.add(slugify(tag));
  }
  for (const tag of tags) add(`/tags/${tag}/`);
  const body = [...urls.entries()].map(([path, lastmod]) => `<url><loc>${escapeXml(absoluteUrl(path, site))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
