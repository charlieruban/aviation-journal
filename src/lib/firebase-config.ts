// Public Firebase web configuration for Airways Record accounts and comments.
// These values identify the Firebase project in the browser; they are not
// passwords or secret keys. Access is controlled by Firestore/Storage rules
// (see firestore.rules and storage.rules in the repository root).
// Firebase Analytics is deliberately not used: Google Analytics 4
// (G-SGE9EWGG1J) is already installed with consent, and loading Firebase
// Analytics as well would double-count readers.
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAxUVJYbVodR6CpInjuP7OoMtFoUaNOaj4',
  authDomain: 'airways-record.firebaseapp.com',
  projectId: 'airways-record',
  storageBucket: 'airways-record.firebasestorage.app',
  messagingSenderId: '428599380006',
  appId: '1:428599380006:web:d34721e935b353c07b7ee7'
};

// The single administrator account. The same email is enforced in
// firestore.rules and storage.rules, so hiding buttons in the UI is never
// the only protection.
export const ADMIN_EMAIL = 'airlinejournal@gmail.com';

export const COMMENT_MAX_LENGTH = 1000;
export const COMMENT_MIN_INTERVAL_MS = 30000;
