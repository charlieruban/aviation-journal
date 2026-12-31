import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { FIREBASE_CONFIG, ADMIN_EMAIL } from '../lib/firebase-config';

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;

export function firebaseApp(): FirebaseApp {
  if (!app) app = getApps()[0] ?? initializeApp(FIREBASE_CONFIG);
  return app;
}

export function firebaseAuth(): Auth {
  if (!auth) auth = getAuth(firebaseApp());
  return auth;
}

export function firestore(): Firestore {
  if (!db) db = getFirestore(firebaseApp());
  return db;
}

export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase() === ADMIN_EMAIL;
}

export function friendlyAuthError(error: unknown): string {
  const rawCode = (error as { code?: string })?.code || '';
  const rawMessage = (error as { message?: string })?.message || '';
  const code = rawCode || rawMessage.match(/\((auth\/[^)]+)\)/)?.[1] || '';
  let message: string;
  switch (code) {
    case 'auth/invalid-email':
    case 'auth/missing-email':
      message = 'Enter a valid email address, for example you@example.com.';
      break;
    case 'auth/missing-password':
      message = 'Enter your password.';
      break;
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      message = 'Email or password is incorrect. Check both, or use Forgot password.';
      break;
    case 'auth/email-already-in-use':
    case 'auth/credential-already-in-use':
    case 'auth/account-exists-with-different-credential':
      message = 'An account with that email already exists. Try signing in instead.';
      break;
    case 'auth/weak-password':
      message = 'Password is too weak. Use at least 6 characters, with a mix of letters and numbers.';
      break;
    case 'auth/unauthorized-domain':
      message = 'Sign-in is not authorised for this website address yet. The site owner needs to add airwaysrecord.com in Firebase Authentication settings.';
      break;
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      message = 'This sign-in method is not switched on yet. The site owner needs to enable Email/Password or Google in Firebase Authentication.';
      break;
    case 'auth/invalid-api-key':
    case 'auth/api-key-not-valid':
    case 'auth/app-not-authorized':
    case 'auth/invalid-app-credential':
      message = 'The sign-in service is not configured correctly. Please contact Airways Record.';
      break;
    case 'auth/user-disabled':
      message = 'This account has been disabled. Please contact Airways Record.';
      break;
    case 'auth/too-many-requests':
      message = 'Too many attempts. Please wait a few minutes and try again.';
      break;
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      message = 'Google sign-in was closed before finishing. Please try again.';
      break;
    case 'auth/popup-blocked':
      message = 'Your browser blocked the Google sign-in window. Allow pop-ups for Airways Record and try again.';
      break;
    case 'auth/network-request-failed':
    case 'unavailable':
      message = 'Network problem. Check your connection and try again.';
      break;
    case 'auth/timeout':
    case 'deadline-exceeded':
      message = 'The request timed out. Check your connection and try again.';
      break;
    case 'auth/quota-exceeded':
    case 'resource-exhausted':
      message = 'The sign-in service is busy right now. Please try again later.';
      break;
    case 'auth/requires-recent-login':
      message = 'For security, sign in again and then retry.';
      break;
    case 'permission-denied':
    case 'unauthenticated':
      message = 'You do not have permission to do that. Sign in and try again.';
      break;
    case 'failed-precondition':
      message = 'Comments are still being set up. Please try again in a few minutes.';
      break;
    default:
      message = 'Something went wrong. Please try again.';
  }
  return code ? `${message} (Error code: ${code})` : message;
}
