import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, GoogleAuthProvider, signOut, updateProfile, type User
} from 'firebase/auth';
import {
  collection, query, where, orderBy, limit, onSnapshot, addDoc, deleteDoc, doc,
  serverTimestamp, type Timestamp
} from 'firebase/firestore';
import { firebaseAuth, firestore, isAdminEmail, friendlyAuthError } from './firebase-client';
import { COMMENT_MAX_LENGTH, COMMENT_MIN_INTERVAL_MS } from '../lib/firebase-config';

interface CommentDoc {
  id: string;
  articleSlug: string;
  uid: string;
  displayName: string;
  text: string;
  createdAt: Timestamp | null;
}

export function initComments(section: HTMLElement): void {
  const slug = section.dataset.articleSlug || '';
  const auth = firebaseAuth();
  const db = firestore();

  const loginForm = section.querySelector<HTMLFormElement>('[data-comments-login]')!;
  const userBar = section.querySelector<HTMLElement>('[data-comments-user]')!;
  const userLabel = section.querySelector<HTMLElement>('[data-comments-user-label]')!;
  const authNote = section.querySelector<HTMLElement>('[data-comments-auth-note]')!;
  const errorBox = section.querySelector<HTMLElement>('[data-comments-error]')!;
  const form = section.querySelector<HTMLFormElement>('[data-comments-form]')!;
  const textarea = form.querySelector<HTMLTextAreaElement>('textarea')!;
  const charCount = section.querySelector<HTMLElement>('[data-comments-charcount]')!;
  const submitButton = section.querySelector<HTMLButtonElement>('[data-comments-submit]')!;
  const list = section.querySelector<HTMLOListElement>('[data-comments-list]')!;
  const status = section.querySelector<HTMLElement>('[data-comments-status]')!;
  const countLabel = section.querySelector<HTMLElement>('[data-comments-count]')!;
  const sortSelect = section.querySelector<HTMLSelectElement>('[data-comments-sort]')!;

  let currentUser: User | null = null;
  let comments: CommentDoc[] = [];
  let authMode: 'signin' | 'signup' = 'signin';

  const showError = (message: string) => {
    errorBox.textContent = message;
    errorBox.hidden = !message;
  };

  loginForm.querySelectorAll<HTMLButtonElement>('[data-auth-mode]').forEach((button) => {
    button.addEventListener('click', () => { authMode = button.dataset.authMode as 'signin' | 'signup'; });
  });

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    showError('');
    const data = new FormData(loginForm);
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    const displayName = String(data.get('displayName') || '').trim();
    try {
      if (authMode === 'signup') {
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        if (displayName) await updateProfile(credential.user, { displayName });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      loginForm.reset();
    } catch (error) {
      showError(friendlyAuthError(error));
    }
  });

  section.querySelector('[data-comments-google]')?.addEventListener('click', async () => {
    showError('');
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      showError(friendlyAuthError(error));
    }
  });

  section.querySelector('[data-comments-signout]')?.addEventListener('click', () => { void signOut(auth); });

  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    const signedIn = !!user;
    loginForm.hidden = signedIn;
    userBar.hidden = !signedIn;
    form.hidden = !signedIn;
    authNote.hidden = signedIn;
    if (user) {
      const name = user.displayName || user.email || 'Reader';
      userLabel.textContent = isAdminEmail(user.email) ? `${name} (admin)` : `Signed in as ${name}`;
    }
    render();
  });

  textarea.addEventListener('input', () => {
    charCount.textContent = `${textarea.value.length} / ${COMMENT_MAX_LENGTH}`;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!currentUser) return;
    showError('');
    const text = textarea.value.trim();
    if (!text) { showError('Write a comment first.'); return; }
    if (text.length > COMMENT_MAX_LENGTH) { showError(`Comments are limited to ${COMMENT_MAX_LENGTH} characters.`); return; }
    if (/https?:\/\/|www\./i.test(text)) { showError('Links are not allowed in comments.'); return; }
    const lastKey = 'airways-record-last-comment';
    const last = Number(localStorage.getItem(lastKey) || 0);
    const waitMs = COMMENT_MIN_INTERVAL_MS - (Date.now() - last);
    if (waitMs > 0) {
      showError(`Please wait ${Math.ceil(waitMs / 1000)} seconds before posting again.`);
      return;
    }
    submitButton.disabled = true;
    try {
      await addDoc(collection(db, 'comments'), {
        articleSlug: slug,
        uid: currentUser.uid,
        displayName: (currentUser.displayName || 'Reader').slice(0, 60),
        text,
        createdAt: serverTimestamp()
      });
      localStorage.setItem(lastKey, String(Date.now()));
      textarea.value = '';
      charCount.textContent = `0 / ${COMMENT_MAX_LENGTH}`;
    } catch (error) {
      showError(friendlyAuthError(error));
    } finally {
      submitButton.disabled = false;
    }
  });

  sortSelect.addEventListener('change', render);

  const commentsQuery = query(
    collection(db, 'comments'),
    where('articleSlug', '==', slug),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  onSnapshot(commentsQuery, (snapshot) => {
    comments = snapshot.docs.map((entry) => ({ id: entry.id, ...(entry.data() as Omit<CommentDoc, 'id'>) }));
    render();
  }, () => {
    status.textContent = 'Comments could not be loaded right now.';
  });

  function render(): void {
    const sorted = [...comments].sort((a, b) => {
      const aTime = a.createdAt?.toMillis() ?? Date.now();
      const bTime = b.createdAt?.toMillis() ?? Date.now();
      return sortSelect.value === 'oldest' ? aTime - bTime : bTime - aTime;
    });
    countLabel.textContent = comments.length ? `(${comments.length})` : '';
    status.textContent = comments.length ? '' : 'No comments yet. Be the first to share your view.';
    status.hidden = comments.length > 0;
    list.replaceChildren(...sorted.map(renderComment));
  }

  function renderComment(comment: CommentDoc): HTMLLIElement {
    const item = document.createElement('li');
    item.className = 'comment';

    const header = document.createElement('div');
    header.className = 'comment-header';
    const name = document.createElement('strong');
    name.textContent = comment.displayName || 'Reader';
    const time = document.createElement('time');
    if (comment.createdAt) {
      const date = comment.createdAt.toDate();
      time.dateTime = date.toISOString();
      time.textContent = date.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } else {
      time.textContent = 'Just now';
    }
    header.append(name, time);

    // Text only: textContent, never innerHTML, so comment HTML cannot run.
    const body = document.createElement('p');
    body.className = 'comment-text';
    body.textContent = comment.text;

    item.append(header, body);

    const canDelete = !!currentUser && (currentUser.uid === comment.uid || isAdminEmail(currentUser.email));
    if (canDelete) {
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'button comment-delete';
      deleteButton.textContent = isAdminEmail(currentUser?.email) && currentUser?.uid !== comment.uid ? 'Delete (admin)' : 'Delete';
      deleteButton.addEventListener('click', async () => {
        if (!window.confirm('Delete this comment?')) return;
        try {
          await deleteDoc(doc(db, 'comments', comment.id));
        } catch (error) {
          showError(friendlyAuthError(error));
        }
      });
      item.append(deleteButton);
    }
    return item;
  }
}
