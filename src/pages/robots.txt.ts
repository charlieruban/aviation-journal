import type { APIRoute } from 'astro';
import { absoluteUrl } from '../lib/site';

// Search and answer-engine crawlers are explicitly welcome: Airways Record
// wants to be found and cited by Google, Bing and AI assistants (ChatGPT,
// Claude, Gemini, Perplexity and similar). Private/utility pages stay out.
const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai',
  'Google-Extended', 'PerplexityBot', 'Perplexity-User',
  'Applebot-Extended', 'Meta-ExternalAgent', 'CCBot', 'cohere-ai'
];

export const GET: APIRoute = ({ site }) => {
  const rules = (agent: string) => [
    `User-agent: ${agent}`,
    'Allow: /',
    'Disallow: /search/',
    'Disallow: /saved/',
    'Disallow: /account/',
    'Disallow: /admin/',
    ''
  ].join('\n');
  const body = [
    rules('*'),
    ...AI_CRAWLERS.map(rules),
    `Sitemap: ${absoluteUrl('/sitemap.xml', site)}`,
    `Sitemap: ${absoluteUrl('/news-sitemap.xml', site)}`,
    ''
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
