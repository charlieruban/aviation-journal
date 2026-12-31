import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, GoogleAuthProvider, signOut, updateProfile, sendPasswordResetEmail
} from 'firebase/auth';
import { firebaseAuth, isAdminEmail, friendlyAuthError } from './firebase-client';

export function initAccount(): void {
  const root = document.querySelector<HTMLElement>('[data-account]');
  if (!root) return;
  const auth = firebaseAuth();
  const loginForm = root.querySelector<HTMLFormElement>('[data-account-login]')!;
  const profile = root.querySelector<HTMLElement>('[data-account-profile]')!;
  const label = root.querySelector<HTMLElement>('[data-account-label]')!;
  const adminLink = root.querySelector<HTMLElement>('[data-account-admin]')!;
  const errorBox = root.querySelector<HTMLElement>('[data-account-error]')!;
  const status = root.querySelector<HTMLElement>('[data-account-status]')!;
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

  root.querySelector('[data-account-google]')?.addEventListener('click', async () => {
    showError('');
    try { await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch (error) { showError(friendlyAuthError(error)); }
  });

  root.querySelector('[data-account-reset]')?.addEventListener('click', async () => {
    const email = String(new FormData(loginForm).get('email') || '').trim();
    if (!email) { showError('Enter your email first, then tap Forgot password.'); return; }
    try {
      await sendPasswordResetEmail(auth, email);
      status.hidden = false;
      status.textContent = 'Password reset email sent. Check your inbox.';
    } catch (error) {
      showError(friendlyAuthError(error));
    }
  });

  root.querySelector('[data-account-signout]')?.addEventListener('click', () => { void signOut(auth); });

  onAuthStateChanged(auth, (user) => {
    status.hidden = true;
    loginForm.hidden = !!user;
    profile.hidden = !user;
    if (user) {
      const name = user.displayName || user.email || 'Reader';
      label.textContent = isAdminEmail(user.email)
        ? `Signed in as ${name} (admin).`
        : `Signed in as ${name}.`;
      adminLink.hidden = !isAdminEmail(user.email);
    }
  });
}
