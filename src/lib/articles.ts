import { getCollection, type CollectionEntry } from 'astro:content';
import { countryByName } from './countries';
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

export function relatedArticles(article: Article, all: Article[], limit = 3): Article[] {
  return all
    .filter((a) => a.data.slug !== article.data.slug)
    .map((a) => {
      let score = 0;
      if (a.data.category === article.data.category) score += 3;
      score += a.data.countries.filter((c) => article.data.countries.includes(c)).length * 2;
      score += a.data.tags.filter((t) => article.data.tags.includes(t)).length;
      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || y.a.data.publishedAt.getTime() - x.a.data.publishedAt.getTime())
    .slice(0, limit)
    .map((x) => x.a);
}

export function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
