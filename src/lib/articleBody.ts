import { linkify } from './entities';

export interface ArticleBlock {
  type: 'heading' | 'subheading' | 'paragraph' | 'list' | 'quote';
  html?: string;
  items?: string[];
}

function inline(text: string, used: Set<string>): string {
  // Support **bold**, *italic* and [label](https:// or /relative) links.
  // Everything else is escaped and entity-linkified by linkify().
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\((?:https:\/\/|\/)[^)\s]+\))/g);
  return tokens.map((token) => {
    if (!token) return '';
    if (token.startsWith('**') && token.endsWith('**')) {
      return `<strong>${linkify(token.slice(2, -2), used)}</strong>`;
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return `<em>${linkify(token.slice(1, -1), used)}</em>`;
    }
    const link = token.match(/^\[([^\]]+)\]\(((?:https:\/\/|\/)[^)\s]+)\)$/);
    if (link) {
      const external = link[2].startsWith('https://');
      const label = link[1].replace(/&/g, '&amp;').replace(/</g, '&lt;');
      return `<a href="${link[2]}"${external ? ' rel="noopener"' : ''}>${label}</a>`;
    }
    return linkify(token, used);
  }).join('');
}

/** Parse a long-form markdown body into renderable blocks with entity links. */
export function parseArticleBody(body: string, used: Set<string>): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  for (const chunk of body.split(/\n\s*\n/)) {
    const text = chunk.trim();
    if (!text) continue;
    if (text.startsWith('### ')) {
      blocks.push({ type: 'subheading', html: inline(text.slice(4).trim(), used) });
    } else if (text.startsWith('## ')) {
      blocks.push({ type: 'heading', html: inline(text.slice(3).trim(), used) });
    } else if (/^[-*]\s+/m.test(text) && text.split('\n').every((line) => /^[-*]\s+/.test(line.trim()))) {
      blocks.push({
        type: 'list',
        items: text.split('\n').map((line) => inline(line.trim().replace(/^[-*]\s+/, ''), used))
      });
    } else if (text.startsWith('> ')) {
      blocks.push({ type: 'quote', html: inline(text.replace(/^>\s?/gm, '').replace(/\n/g, ' '), used) });
    } else {
      blocks.push({ type: 'paragraph', html: inline(text.replace(/\n/g, ' '), used) });
    }
  }
  return blocks;
}
