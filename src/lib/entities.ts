import entitiesData from '../data/entities.json';
import { withBase } from './site';

export interface Entity {
  name: string;
  slug: string;
  type: string;
  aliases: string[];
  founded?: string;
  headquarters?: string;
  ceo?: string;
  employees?: string;
  fleet?: string;
  locations?: string;
  paragraphs: string[];
  sourceUrls?: string[];
}

export const ENTITIES = entitiesData as Entity[];

export function entityPath(entity: Entity): string {
  return `/companies/${entity.slug}/`;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Longest aliases first so "Airbus A320neo" wins over "Airbus".
const ALIAS_INDEX: { alias: string; entity: Entity }[] = ENTITIES
  .flatMap((entity) => [...new Set([entity.name, ...(entity.aliases || [])])].map((alias) => ({ alias, entity })))
  .filter((item) => item.alias.length >= 3)
  .sort((a, b) => b.alias.length - a.alias.length);

/**
 * Link the first mention of each known company, airline, aircraft or airport
 * in a piece of plain text. Pass a shared `used` set across an article so each
 * entity is linked once per page, which keeps reading clean and SEO natural.
 */
export function linkify(text: string, used: Set<string> = new Set(), excludeSlug?: string): string {
  let html = escapeHtml(text);
  for (const { alias, entity } of ALIAS_INDEX) {
    if (used.has(entity.slug) || entity.slug === excludeSlug) continue;
    const pattern = new RegExp(`(?<![\\w>/-])(${escapeRegExp(escapeHtml(alias))})(?![\\w-])`);
    if (pattern.test(html)) {
      html = html.replace(pattern, `<a class="entity-link" href="${withBase(entityPath(entity))}">$1</a>`);
      used.add(entity.slug);
    }
  }
  return html;
}

export function entityMentionedIn(entity: Entity, text: string): boolean {
  const haystack = ` ${text} `;
  return [entity.name, ...(entity.aliases || [])].some((alias) =>
    new RegExp(`(?<![\\w/-])${escapeRegExp(alias)}(?![\\w-])`).test(haystack));
}
