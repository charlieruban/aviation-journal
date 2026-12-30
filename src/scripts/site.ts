const savedKey = 'aviation-journal-saved-v1';
let toastTimer: number | undefined;
function showToast(message: string) {
  let toast = document.querySelector<HTMLElement>('[data-toast]');
  if (!toast) { toast = document.createElement('div'); toast.dataset.toast=''; toast.setAttribute('role','status'); toast.setAttribute('aria-live','polite'); document.body.append(toast); }
  toast.textContent = message; toast.classList.add('show');
  window.clearTimeout(toastTimer); toastTimer = window.setTimeout(()=>toast?.classList.remove('show'), 2600);
}

function relative(date: Date): string {
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60]
  ];
  const fmt = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });
  for (const [unit, size] of units) if (abs >= size) return fmt.format(Math.round(seconds / size), unit);
  return 'just now';
}

document.querySelectorAll<HTMLElement>('[data-relative-time]').forEach((el) => {
  const value = el.getAttribute('datetime') || el.dataset.relativeTime;
  if (value) el.textContent = relative(new Date(value));
});

const themeButton = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
function syncThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark' ||
    (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  themeButton?.setAttribute('aria-pressed', String(dark));
  themeButton?.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  const label = themeButton?.querySelector('[data-theme-label]');
  if (label) label.textContent = dark ? 'Light' : 'Dark';
}
syncThemeButton();
themeButton?.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme === 'dark' ||
    (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  const next = dark ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('aviation-journal-theme', next); } catch {}
  syncThemeButton();
});

type SavedStory = { slug: string; title: string; url: string; category: string; publishedAt: string; sourceName: string };
function readSaved(): SavedStory[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(savedKey) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}
function writeSaved(items: SavedStory[]) {
  try { localStorage.setItem(savedKey, JSON.stringify(items)); } catch {}
}
function syncSaveButtons() {
  const saved = new Set(readSaved().map((x) => x.slug));
  document.querySelectorAll<HTMLButtonElement>('[data-save-story]').forEach((button) => {
    const isSaved = saved.has(button.dataset.slug || '');
    button.setAttribute('aria-pressed', String(isSaved));
    button.textContent = isSaved ? 'Saved' : 'Save';
  });
}
document.querySelectorAll<HTMLButtonElement>('[data-save-story]').forEach((button) => {
  button.addEventListener('click', () => {
    const slug = button.dataset.slug || '';
    const items = readSaved();
    const exists = items.some((x) => x.slug === slug);
    writeSaved(exists ? items.filter((x) => x.slug !== slug) : [{
      slug,
      title: button.dataset.title || '',
      url: button.dataset.url || '',
      category: button.dataset.category || '',
      publishedAt: button.dataset.publishedAt || '',
      sourceName: button.dataset.sourceName || ''
    }, ...items]);
    syncSaveButtons(); showToast(exists ? 'Removed from saved stories' : 'Saved. Find it under Saved.');
    document.dispatchEvent(new CustomEvent('aviation-journal:saved-changed'));
  });
});
syncSaveButtons();

document.querySelectorAll<HTMLButtonElement>('[data-share-story]').forEach((button) => {
  button.addEventListener('click', async () => {
    const url = new URL(button.dataset.url || location.href, location.href).toString();
    const title = button.dataset.title || document.title;
    const status = document.querySelector<HTMLElement>('[data-share-status]');
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        if (status) status.textContent = 'Share sheet opened.'; showToast('Share sheet opened');
      } else {
        await navigator.clipboard.writeText(url);
        if (status) status.textContent = 'Link copied.'; showToast('Link copied'); button.textContent='Copied'; window.setTimeout(()=>{button.textContent='Share';},2000);
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        if (status) status.textContent = 'Link copied.'; showToast('Link copied'); button.textContent='Copied'; window.setTimeout(()=>{button.textContent='Share';},2000);
      } catch {
        if (status) status.textContent = `Copy this link: ${url}`; showToast('Could not copy. Copy the link shown below.');
      }
    }
  });
});

document.querySelectorAll<HTMLElement>('[data-load-more-list]').forEach((list) => {
  const pageSize = Number(list.dataset.pageSize || 12);
  const cards = [...list.querySelectorAll<HTMLElement>(':scope > [data-story-card]')];
  const wrap = list.parentElement?.querySelector<HTMLElement>('[data-load-more-wrap]');
  const button = wrap?.querySelector<HTMLButtonElement>('button');
  if (!button || cards.length <= pageSize) return;
  let shown = pageSize;
  const status = wrap?.querySelector<HTMLElement>('[data-feed-status]');
  const sentinel = wrap?.querySelector<HTMLElement>('[data-feed-sentinel]');
  const apply = () => {
    cards.forEach((card, index) => { card.hidden = index >= shown; });
    if (wrap) wrap.hidden = false;
    button.hidden = shown >= cards.length;
    if (status) status.textContent = shown >= cards.length ? 'You are up to date. New stories will appear here.' : (list.dataset.manualOnly ? '' : 'Keep scrolling for more stories');
  };
  const revealMore = () => {
    if (shown >= cards.length) return;
    shown = Math.min(cards.length, shown + pageSize);
    apply();
  };
  apply();
  button.addEventListener('click', revealMore);
  if (sentinel && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) revealMore();
    }, { rootMargin: '900px 0px' });
    observer.observe(sentinel);
  }
});


const menuButton = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const siteMenu = document.querySelector<HTMLElement>('[data-site-menu]');
if (menuButton && siteMenu) {
  const closeMenu = () => {
    siteMenu.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
  };
  menuButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const opening = siteMenu.hidden;
    siteMenu.hidden = !opening;
    menuButton.setAttribute('aria-expanded', String(opening));
    menuButton.setAttribute('aria-label', opening ? 'Close menu' : 'Open menu');
  });
  document.addEventListener('click', (event) => {
    if (!siteMenu.hidden && !siteMenu.contains(event.target as Node)) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !siteMenu.hidden) { closeMenu(); menuButton.focus(); }
  });
  siteMenu.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('a')) closeMenu();
  });
}
