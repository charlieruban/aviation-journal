import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { articlePath } from '../lib/articles';
import { withBase } from '../lib/site';

export const GET: APIRoute = async () => {
  const all = await getCollection('articles');
  const visible = all
    .filter((a) => a.data.status === 'published' || (import.meta.env.DEV && a.data.status === 'sample'))
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
  const index = visible.map((article) => ({
    title: article.data.title,
    standfirst: article.data.standfirst,
    category: article.data.category,
    countries: article.data.countries,
    tags: article.data.tags,
    sourceName: article.data.sourceName,
    publishedAt: article.data.publishedAt.toISOString(),
    status: article.data.status,
    access: article.data.access,
    sponsored: article.data.sponsored,
    sponsorName: article.data.sponsorName || '',
    url: withBase(articlePath(article))
  }));
  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' }
  });
};
