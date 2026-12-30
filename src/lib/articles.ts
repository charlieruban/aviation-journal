import { getCollection, type CollectionEntry } from 'astro:content';
import { countryByName } from './countries';
import { ENTITIES, entityMentionedIn } from './entities';
import { slugify, withBase, CATEGORIES } from './site';

export type Article = CollectionEntry<'articles'>;

export async function getVisibleArticles(): Promise<Article[]> {
  const all = await getCollection('articles');
  return all
    .filter((a) => a.data.status === 'published' || a.data.status === 'sample')
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export async function getPublishedArticles(): Promise<Article[]> {
  const all = await getCollection('articles');
  return all
    .filter((a) => a.data.status === 'published')
    .sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime());
}

export function articlePath(article: Article): string {
  return `/article/${article.data.slug}/`;
}

export function tagPath(tag: string): string {
  const category = CATEGORIES.find((c) => c.toLowerCase() === tag.toLowerCase());
  if (category) return `/${slugify(category)}/`;
  const country = countryByName.get(tag);
  if (country) return `/countries/${country.slug}/`;
  return `/tags/${slugify(tag)}/`;
}

export function tagHref(tag: string): string {
  return withBase(tagPath(tag));
}

export function isListingTag(tag: string): boolean {
  return !CATEGORIES.some((c) => c.toLowerCase() === tag.toLowerCase()) && !countryByName.has(tag);
}

const entityCache = new Map<string, Set<string>>();
function entitiesInTitle(article: Article): Set<string> {
  const cached = entityCache.get(article.data.slug);
  if (cached) return cached;
  const text = `${article.data.title} ${article.data.tags.join(' ')}`;
  const found = new Set(ENTITIES.filter((entity) => entityMentionedIn(entity, text)).map((entity) => entity.slug));
  entityCache.set(article.data.slug, found);
  return found;
}

export function relatedArticles(article: Article, all: Article[], limit = 3): Article[] {
  const ownEntities = entitiesInTitle(article);
  const scored = all
    .filter((a) => a.data.slug !== article.data.slug)
    .map((a) => {
      let score = 0;
      // Same category first; a review also relates strongly to Airlines/Aircraft.
      if (a.data.category === article.data.category) score += 12;
      else if (article.data.category === 'Reviews' && (a.data.category === 'Airlines' || a.data.category === 'Aircraft')) score += 8;
      else if (a.data.category === 'Reviews' && (article.data.category === 'Airlines' || article.data.category === 'Aircraft')) score += 4;
      // Shared airline/aircraft/airport/company named in the title or tags.
      const sharedEntities = [...entitiesInTitle(a)].filter((slug) => ownEntities.has(slug)).length;
      score += sharedEntities * 10;
      score += a.data.tags.filter((t) => article.data.tags.includes(t)).length * 3;
      score += a.data.countries.filter((c) => article.data.countries.includes(c)).length * 2;
      return { a, score };
    })
    .sort((x, y) => y.score - x.score || y.a.data.publishedAt.getTime() - x.a.data.publishedAt.getTime());
  const related = scored.filter((x) => x.score > 0).slice(0, limit).map((x) => x.a);
  // Only if nothing genuinely matches, top up with the newest stories so the
  // section still shows three cards. Never more than the limit.
  if (related.length < limit) {
    for (const { a } of scored) {
      if (related.length >= limit) break;
      if (!related.some((item) => item.data.slug === a.data.slug)) related.push(a);
    }
  }
  return related.slice(0, limit);
}

export function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
