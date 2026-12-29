import type { APIRoute } from 'astro';
import { getPublishedArticles, articlePath, escapeXml } from '../lib/articles';
import { SITE, absoluteUrl } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const cutoff = Date.now() - 2 * 24 * 60 * 60 * 1000;
  const articles = (await getPublishedArticles()).filter((a) => a.data.publishedAt.getTime() >= cutoff);
  const body = articles.map((a) => `<url><loc>${escapeXml(absoluteUrl(articlePath(a), site))}</loc><news:news><news:publication><news:name>${escapeXml(SITE.name)}</news:name><news:language>en</news:language></news:publication><news:publication_date>${a.data.publishedAt.toISOString()}</news:publication_date><news:title>${escapeXml(a.data.title)}</news:title></news:news></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${body}\n</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
