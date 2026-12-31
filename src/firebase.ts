import { FirebaseApp, initializeApp } from 'firebase/app';
import { Auth, getAuth, GoogleAuthProvider } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { firebaseConfig, firestoreDatabaseId } from './firebaseConfig';

export const isFileProtocol =
  typeof window !== 'undefined' && window.location.protocol === 'file:';

export const isFirebaseConfigured = Boolean(
  !isFileProtocol &&
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
export const googleProvider = new GoogleAuthProvider();

if (isFirebaseConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = firestoreDatabaseId ? getFirestore(app, firestoreDatabaseId) : getFirestore(app);
  } catch (err) {
    console.warn('Firebase initialization skipped in restricted environment:', err);
    app = null;
    auth = null;
    db = null;
  }
}

export { app, auth, db };
