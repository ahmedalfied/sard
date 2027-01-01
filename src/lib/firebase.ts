import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';

/**
 * Firebase for Sard
 * =================
 * Uses Ahmed's existing project `maktaba-2026` on the **Spark** (free) plan.
 * Only Authentication is used: no Firestore, no Storage, no billing.
 *
 * These values are public browser identifiers, not secrets — they ship in every
 * Firebase web app. The project's Firebase Auth settings must list the site's
 * domain under "Authorized domains" or Google sign-in returns
 * `auth/unauthorized-domain`.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyDPi_6gijJ81jjFeJPMd-DBA-T95UAHs_4',
  authDomain: 'maktaba-2026.firebaseapp.com',
  projectId: 'maktaba-2026',
  appId: '1:673300705612:web:087f93059af0c8fe4adfe9',
};

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

export function firebaseAuth(): Auth {
  if (!auth) {
    app = initializeApp(firebaseConfig, 'sard');
    auth = getAuth(app);
    auth.useDeviceLanguage();
  }
  return auth;
}

export async function signInWithGoogleAccount(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(firebaseAuth(), provider);
  return result.user;
}

export async function signOutOfFirebase(): Promise<void> {
  try {
    await firebaseSignOut(firebaseAuth());
  } catch {
    // Signing out locally is enough if the network call fails.
  }
}

export type AuthFailure =
  | 'unauthorized-domain'
  | 'popup-blocked'
  | 'cancelled'
  | 'network'
  | 'unknown';

export function classifyAuthError(error: unknown): AuthFailure {
  const code =
    typeof error === 'object' && error && 'code' in error
      ? String((error as { code?: string }).code)
      : '';
  if (code.includes('unauthorized-domain')) return 'unauthorized-domain';
  if (code.includes('popup-blocked')) return 'popup-blocked';
  if (code.includes('popup-closed') || code.includes('cancelled-popup')) return 'cancelled';
  if (code.includes('network')) return 'network';
  return 'unknown';
}
