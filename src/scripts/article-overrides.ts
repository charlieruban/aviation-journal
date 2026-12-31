import { doc, getDoc } from 'firebase/firestore';
import { firestore } from './firebase-client';

// Admin article overrides stored in Firestore (articleOverrides/{slug}).
// They let the admin correct a headline, standfirst, image or body, or hide
// an article, without a code deploy. The static markdown in GitHub remains
// the permanent record and the version search engines index; overrides are
// applied in the reader's browser. See README "Admin and comments".
export async function applyArticleOverride(slug: string): Promise<void> {
  try {
    const snapshot = await getDoc(doc(firestore(), 'articleOverrides', slug));
    if (!snapshot.exists()) return;
    const override = snapshot.data() as {
      title?: string; standfirst?: string; imageUrl?: string;
      bodyText?: string; hidden?: boolean;
    };

    if (override.hidden) {
      const shell = document.querySelector('.article-shell');
      if (shell) {
        const message = document.createElement('p');
        message.className = 'article-hidden-note';
        message.textContent = 'This article is currently unavailable.';
        shell.replaceChildren(message);
      }
      document.querySelector('[data-comments]')?.remove();
      return;
    }

    if (override.title) {
      const heading = document.querySelector('.article-shell h1');
      if (heading) heading.textContent = override.title;
      document.title = `${override.title} | Airways Record`;
    }
    if (override.standfirst) {
      const standfirst = document.querySelector('.article-standfirst');
      if (standfirst) standfirst.textContent = override.standfirst;
    }
    if (override.imageUrl) {
      const image = document.querySelector<HTMLImageElement>('.article-image img');
      if (image) image.src = override.imageUrl;
    }
    if (override.bodyText) {
      const bodies = document.querySelectorAll('.article-shell .article-body');
      if (bodies.length) {
        const container = document.createElement('div');
        container.className = 'article-body long-form-body';
        for (const block of override.bodyText.split(/\n\s*\n/)) {
          const trimmed = block.trim();
          if (!trimmed) continue;
          if (trimmed.startsWith('## ')) {
            const heading = document.createElement('h2');
            heading.textContent = trimmed.slice(3).trim();
            container.append(heading);
          } else {
            const paragraph = document.createElement('p');
            paragraph.textContent = trimmed;
            container.append(paragraph);
          }
        }
        bodies[0].replaceWith(container);
        bodies.forEach((body, index) => { if (index > 0) body.remove(); });
      }
    }
  } catch {
    // Overrides are an enhancement; the static article must always render.
  }
}
