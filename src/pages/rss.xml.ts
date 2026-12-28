import type { APIRoute } from 'astro';
import { getPublishedArticles, articlePath, escapeXml } from '../lib/articles';
import { SITE, absoluteUrl } from '../lib/site';

export const GET: APIRoute = async ({ site }) => {
  const articles = await getPublishedArticles();
  const items = articles.map((article) => {
    const d = article.data;
    const link = absoluteUrl(articlePath(article), site);
    return `<item>
<title>${escapeXml(d.title)}</title>
<link>${escapeXml(link)}</link>
<guid isPermaLink="true">${escapeXml(link)}</guid>
<description>${escapeXml(d.standfirst)}</description>
<pubDate>${d.publishedAt.toUTCString()}</pubDate>
<category>${escapeXml(d.category)}</category>
</item>`;
  }).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${escapeXml(SITE.name)}</title>
<link>${escapeXml(absoluteUrl('/', site))}</link>
<description>${escapeXml(SITE.description)}</description>
<language>en-gb</language>
<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
