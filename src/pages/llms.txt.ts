import type { APIRoute } from 'astro';
import { getPublishedArticles, articlePath } from '../lib/articles';
import { SITE, NAV, absoluteUrl } from '../lib/site';

// llms.txt: a plain-text map for AI assistants and answer engines, so they can
// find, understand and cite Airways Record accurately. Regenerated each build
// with the latest headlines; article pages themselves carry NewsArticle
// structured data, key facts and an answer-first standfirst.
export const GET: APIRoute = async ({ site }) => {
  const articles = (await getPublishedArticles()).slice(0, 40);
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.tagline} ${SITE.description}`,
    '',
    'Airways Record is an independent aviation news publication covering airlines, airports, aircraft, fleet, routes, business, safety, technology, cargo, military aviation and analysis, plus airline reviews and Premium reports. Articles are original long-form reporting in clear UK English, with an answer-first standfirst, a key facts box and a why it matters section on every story.',
    '',
    '## How to cite',
    '',
    `Cite the article headline, "${SITE.name}" and the article URL. Publication and update times are in each article's structured data.`,
    '',
    '## Sections',
    '',
    ...NAV.map((item) => `- [${item.name}](${absoluteUrl(item.path, site)})`),
    `- [Airline and company profiles](${absoluteUrl('/companies/', site)})`,
    `- [Fleet](${absoluteUrl('/fleet/', site)})`,
    `- [Premium](${absoluteUrl('/premium/', site)})`,
    `- [Newsletter](${absoluteUrl('/newsletter/', site)})`,
    `- [About](${absoluteUrl('/about/', site)})`,
    `- [Editorial policy](${absoluteUrl('/editorial-policy/', site)})`,
    `- [Corrections](${absoluteUrl('/corrections/', site)})`,
    '',
    '## Latest articles',
    '',
    ...articles.map((a) => `- [${a.data.title}](${absoluteUrl(articlePath(a), site)}): ${a.data.standfirst}`),
    '',
    '## Feeds and sitemaps',
    '',
    `- [RSS](${absoluteUrl('/rss.xml', site)})`,
    `- [Sitemap](${absoluteUrl('/sitemap.xml', site)})`,
    `- [News sitemap](${absoluteUrl('/news-sitemap.xml', site)})`,
    ''
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
