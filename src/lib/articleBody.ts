import { linkify } from './entities';
import { splitParagraph } from './editorial.mjs';

export interface ArticleBlock {
  type: 'heading' | 'subheading' | 'paragraph' | 'list' | 'quote' | 'image';
  html?: string;
  items?: string[];
  src?: string;
  alt?: string;
  caption?: string;
  portrait?: boolean;
  focus?: string;
  fit?: 'cover' | 'contain';
  width?: number;
  height?: number;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Only https or site-local image paths; relative ../../images/... normalises to /images/... */
function safeImageSrc(raw: string): string | null {
  const src = raw.trim();
  if (/^https:\/\/[^\s"'<>]+$/i.test(src)) return src;
  const local = src.replace(/^(?:\.\.\/)+/, '/').replace(/^\.\//, '/');
  if (/^\/[A-Za-z0-9._~%/-]+$/.test(local) && !local.includes('..')) return local;
  return null;
}

function attr(tag: string, name: string): string {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
  return (m?.[1] ?? m?.[2] ?? '').trim();
}

/** Safe <figure><img><figcaption> or markdown ![alt](src) image block, else null. */
function parseImageBlock(text: string): ArticleBlock | null {
  const md = text.match(/^!\[([^\]]*)\]\(([^)\s]+)\)(?:\s*\n\s*\*([^*]+)\*)?$/);
  if (md) {
    const src = safeImageSrc(md[2]);
    if (!src) return null;
    return { type: 'image', src, alt: escapeHtml(md[1].trim()), caption: md[3] ? escapeHtml(md[3].trim()) : undefined };
  }
  if (!/^<(figure|img)\b/i.test(text)) return null;
  const img = text.match(/<img\b[^>]*>/i)?.[0];
  if (!img) return null;
  const src = safeImageSrc(attr(img, 'src'));
  if (!src) return null;
  const captionRaw = text.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '';
  const caption = captionRaw.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  // Portrait 3:4 only when explicitly marked (Ventus asks for it):
  // <figure class="image-portrait" data-focus="center 30%"><img ...></figure>
  const figureTag = text.match(/<figure\b[^>]*>/i)?.[0] ?? '';
  const classes = `${attr(figureTag, 'class')} ${attr(img, 'class')}`;
  const portrait = /\bimage-portrait\b/.test(classes);
  const focusRaw = attr(figureTag, 'data-focus') || attr(img, 'data-focus');
  const focus = /^(left|center|right|\d{1,3}%)(\s+(top|center|bottom|\d{1,3}%))?$/.test(focusRaw) ? focusRaw : undefined;
  // Wide subject spanning edge to edge (aircraft nose to tail): mark
  // data-fit="contain" or class "image-fit-contain" so the full subject
  // stays framed inside 3:2 instead of the crop cutting nose/tail off.
  const fitRaw = attr(figureTag, 'data-fit') || attr(img, 'data-fit');
  const fit = fitRaw === 'contain' || /\bimage-fit-contain\b/.test(classes) ? 'contain' : undefined;
  const width = Number(attr(figureTag, 'data-width') || attr(img, 'data-width')) || undefined;
  const height = Number(attr(figureTag, 'data-height') || attr(img, 'data-height')) || undefined;
  return { type: 'image', src, alt: escapeHtml(attr(img, 'alt')), caption: caption ? escapeHtml(caption) : undefined, portrait, focus, fit, width, height };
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

/** Italic-only paragraph directly after an image = its caption (Neos/flydubai pattern). */
function parseCaptionChunk(text: string): string | null {
  const m = text.match(/^\*([^*]+)\*$/) ?? text.match(/^_([^_]+)_$/);
  if (!m) return null;
  const caption = m[1].replace(/\s+/g, ' ').trim();
  return caption ? escapeHtml(caption) : null;
}

/** Parse a long-form markdown body into renderable blocks with entity links. */
export function parseArticleBody(body: string, used: Set<string>): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  const chunks = body.split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean);
  for (let i = 0; i < chunks.length; i++) {
    const text = chunks[i];
    const image = parseImageBlock(text);
    if (image) {
      // Merge a following italic-only caption paragraph into the figure,
      // so it renders as <figcaption class="article-caption">, not body text.
      if (!image.caption && i + 1 < chunks.length) {
        const caption = parseCaptionChunk(chunks[i + 1]);
        if (caption) {
          image.caption = caption;
          i++;
        }
      }
      blocks.push(image);
    } else if (text.startsWith('### ')) {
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
      // Short paragraphs (Ventus, 2027-01-01): never render a wall of text.
      // Split any paragraph over 3 sentences into 2 to 3 sentence
      // paragraphs with clear gaps, for current and future articles alike.
      for (const paragraph of splitParagraph(text.replace(/\n/g, ' '))) {
        blocks.push({ type: 'paragraph', html: inline(paragraph, used) });
      }
    }
  }
  return blocks;
}
