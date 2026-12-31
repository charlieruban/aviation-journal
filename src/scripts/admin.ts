import { onAuthStateChanged } from 'firebase/auth';
import {
  collection, query, orderBy, limit, getDocs, deleteDoc, doc, getDoc, setDoc,
  addDoc, serverTimestamp, type Timestamp
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { firebaseAuth, firestore, firebaseApp, isAdminEmail, friendlyAuthError } from './firebase-client';

interface SearchEntry { title: string; slug?: string; url?: string; }

export function initAdmin(): void {
  const root = document.querySelector<HTMLElement>('[data-admin]');
  if (!root) return;
  const auth = firebaseAuth();
  const db = firestore();
  const status = root.querySelector<HTMLElement>('[data-admin-status]')!;
  const errorBox = root.querySelector<HTMLElement>('[data-admin-error]')!;
  const denied = root.querySelector<HTMLElement>('[data-admin-denied]')!;
  const panel = root.querySelector<HTMLElement>('[data-admin-panel]')!;
  const label = root.querySelector<HTMLElement>('[data-admin-label]')!;
  const commentsList = root.querySelector<HTMLOListElement>('[data-admin-comments]')!;
  const searchForm = root.querySelector<HTMLFormElement>('[data-admin-search]')!;
  const results = root.querySelector<HTMLUListElement>('[data-admin-results]')!;
  const overrideForm = root.querySelector<HTMLFormElement>('[data-admin-override]')!;
  const draftForm = root.querySelector<HTMLFormElement>('[data-admin-draft]')!;
  const draftsList = root.querySelector<HTMLUListElement>('[data-admin-drafts]')!;
  let currentSlug = '';
  let searchIndex: SearchEntry[] = [];

  const showError = (message: string) => {
    errorBox.textContent = message;
    errorBox.hidden = !message;
  };
  const note = (message: string) => { status.hidden = false; status.textContent = message; };

  onAuthStateChanged(auth, (user) => {
    const admin = !!user && isAdminEmail(user.email);
    status.hidden = admin;
    denied.hidden = admin;
    panel.hidden = !admin;
    if (admin) {
      label.textContent = `Signed in as ${user!.email} (admin).`;
      void loadComments();
      void loadDrafts();
      void loadSearchIndex();
    }
  });

  async function loadComments(): Promise<void> {
    try {
      const snapshot = await getDocs(query(collection(db, 'comments'), orderBy('createdAt', 'desc'), limit(100)));
      commentsList.replaceChildren(...snapshot.docs.map((entry) => {
        const data = entry.data() as { displayName?: string; text?: string; articleSlug?: string; createdAt?: Timestamp };
        const item = document.createElement('li');
        item.className = 'comment';
        const header = document.createElement('div');
        header.className = 'comment-header';
        const name = document.createElement('strong');
        name.textContent = data.displayName || 'Reader';
        const meta = document.createElement('span');
        meta.textContent = data.articleSlug || '';
        header.append(name, meta);
        const body = document.createElement('p');
        body.className = 'comment-text';
        body.textContent = data.text || '';
        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'button comment-delete';
        deleteButton.textContent = 'Delete comment';
        deleteButton.addEventListener('click', async () => {
          if (!window.confirm('Delete this comment permanently?')) return;
          try { await deleteDoc(doc(db, 'comments', entry.id)); item.remove(); }
          catch (error) { showError(friendlyAuthError(error)); }
        });
        item.append(header, body, deleteButton);
        return item;
      }));
      if (!snapshot.size) note('No comments yet.');
    } catch (error) {
      showError(friendlyAuthError(error));
    }
  }
  root.querySelector('[data-admin-refresh-comments]')?.addEventListener('click', () => { void loadComments(); });

  async function loadSearchIndex(): Promise<void> {
    try {
      const response = await fetch('/search-index.json');
      const data = await response.json() as SearchEntry[] | { articles?: SearchEntry[] };
      searchIndex = Array.isArray(data) ? data : (data.articles || []);
    } catch { searchIndex = []; }
  }

  const queryInput = searchForm.querySelector<HTMLInputElement>('input[name="query"]')!;
  const slugInput = searchForm.querySelector<HTMLInputElement>('input[name="slug"]')!;
  queryInput.addEventListener('input', () => {
    const term = queryInput.value.trim().toLowerCase();
    results.replaceChildren();
    if (term.length < 2) return;
    const matches = searchIndex
      .filter((entry) => entry.title?.toLowerCase().includes(term))
      .slice(0, 10);
    for (const entry of matches) {
      const slug = entry.slug || (entry.url || '').replace(/^\/article\//, '').replace(/\/$/, '');
      if (!slug) continue;
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button admin-result';
      button.textContent = entry.title;
      button.addEventListener('click', () => { slugInput.value = slug; results.replaceChildren(); });
      item.append(button);
      results.append(item);
    }
  });

  searchForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showError('');
    currentSlug = slugInput.value.trim();
    if (!currentSlug) { showError('Choose an article first.'); return; }
    try {
      const snapshot = await getDoc(doc(db, 'articleOverrides', currentSlug));
      const data = snapshot.exists() ? snapshot.data() : {};
      (overrideForm.elements.namedItem('title') as HTMLInputElement).value = data.title || '';
      (overrideForm.elements.namedItem('standfirst') as HTMLTextAreaElement).value = data.standfirst || '';
      (overrideForm.elements.namedItem('imageUrl') as HTMLInputElement).value = data.imageUrl || '';
      (overrideForm.elements.namedItem('bodyText') as HTMLTextAreaElement).value = data.bodyText || '';
      (overrideForm.elements.namedItem('hidden') as HTMLInputElement).checked = !!data.hidden;
      overrideForm.hidden = false;
      note(snapshot.exists() ? `Override loaded for ${currentSlug}.` : `No override yet for ${currentSlug}. Fill in only what should change.`);
    } catch (error) {
      showError(friendlyAuthError(error));
    }
  });

  overrideForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showError('');
    if (!currentSlug) return;
    const data = new FormData(overrideForm);
    try {
      let imageUrl = String(data.get('imageUrl') || '').trim();
      const file = data.get('imageFile') as File | null;
      if (file && file.size > 0) {
        if (file.size > 5 * 1024 * 1024) { showError('Image must be under 5 MB.'); return; }
        const storage = getStorage(firebaseApp());
        const path = `article-images/${currentSlug}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
        const uploaded = await uploadBytes(ref(storage, path), file, { contentType: file.type });
        imageUrl = await getDownloadURL(uploaded.ref);
      }
      await setDoc(doc(db, 'articleOverrides', currentSlug), {
        title: String(data.get('title') || '').trim(),
        standfirst: String(data.get('standfirst') || '').trim(),
        imageUrl,
        bodyText: String(data.get('bodyText') || '').trim(),
        hidden: data.get('hidden') === 'on',
        updatedAt: serverTimestamp()
      });
      note(`Override saved for ${currentSlug}. Readers see it on the article page straight away.`);
    } catch (error) {
      showError(friendlyAuthError(error));
    }
  });

  root.querySelector('[data-admin-clear-override]')?.addEventListener('click', async () => {
    if (!currentSlug || !window.confirm('Remove the override and restore the original article?')) return;
    try {
      await deleteDoc(doc(db, 'articleOverrides', currentSlug));
      overrideForm.reset();
      note(`Override removed for ${currentSlug}.`);
    } catch (error) {
      showError(friendlyAuthError(error));
    }
  });

  draftForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showError('');
    const data = new FormData(draftForm);
    try {
      await addDoc(collection(db, 'articleDrafts'), {
        title: String(data.get('title') || '').trim(),
        standfirst: String(data.get('standfirst') || '').trim(),
        bodyText: String(data.get('bodyText') || '').trim(),
        createdAt: serverTimestamp()
      });
      draftForm.reset();
      note('Draft saved privately in Firebase.');
      void loadDrafts();
    } catch (error) {
      showError(friendlyAuthError(error));
    }
  });

  async function loadDrafts(): Promise<void> {
    try {
      const snapshot = await getDocs(query(collection(db, 'articleDrafts'), orderBy('createdAt', 'desc'), limit(20)));
      draftsList.replaceChildren(...snapshot.docs.map((entry) => {
        const item = document.createElement('li');
        item.textContent = String(entry.data().title || 'Untitled draft');
        return item;
      }));
    } catch { /* drafts list is optional */ }
  }
}
