import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/site';

export const GET: APIRoute = ({ site }) => {
  const body = `User-agent: *\nAllow: /\nDisallow: /search/\nDisallow: /saved/\nSitemap: ${absoluteUrl('/sitemap.xml', site)}\nSitemap: ${absoluteUrl('/news-sitemap.xml', site)}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
