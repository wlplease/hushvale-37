import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { browserLocalPersistence, getAuth, onAuthStateChanged, setPersistence, signInAnonymously, type Auth } from 'firebase/auth';
import { doc, getDoc, getFirestore, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore/lite';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const configured = Object.values(config).every(value => typeof value === 'string' && value.trim().length > 0);
let servicesPromise: Promise<{ db: Firestore; uid: string }> | null = null;

export function firebaseSyncConfigured() { return configured; }

async function getServices() {
  if (!configured) throw new Error('Cloud progress is not configured.');
  if (!servicesPromise) servicesPromise = (async () => {
    const app: FirebaseApp = getApps().some(item => item.name === 'hushvale-37-client')
      ? getApp('hushvale-37-client')
      : initializeApp(config, 'hushvale-37-client');
    const auth: Auth = getAuth(app);
    await setPersistence(auth, browserLocalPersistence);
    const existingUser = await new Promise<Auth['currentUser']>((resolve, reject) => {
      const unsubscribe = onAuthStateChanged(auth, user => { unsubscribe(); resolve(user); }, error => { unsubscribe(); reject(error); });
    });
    const user = existingUser ?? (await signInAnonymously(auth)).user;
    return { db: getFirestore(app), uid: user.uid };
  })().catch(error => { servicesPromise = null; throw error; });
  return servicesPromise;
}

function progressRef(db: Firestore, uid: string) {
  return doc(db, 'apps', 'hushvale-37', 'users', uid, 'progress', 'hushvale');
}

const allowedDiscoveries = new Set(['fox', 'owl', 'evergreen', 'reindeer']);

export async function loadHushvaleProgress() {
  const { db, uid } = await getServices();
  const snapshot = await getDoc(progressRef(db, uid));
  const discoveries = snapshot.data()?.discoveries;
  if (!Array.isArray(discoveries)) return [];
  return [...new Set(discoveries.filter((id): id is string => typeof id === 'string' && allowedDiscoveries.has(id)))];
}

export async function saveHushvaleProgress(discoveries: string[]) {
  const { db, uid } = await getServices();
  const clean = [...new Set(discoveries.filter(id => allowedDiscoveries.has(id)))];
  await setDoc(progressRef(db, uid), { uid, version: 1, discoveries: clean, updatedAt: serverTimestamp() });
  return clean;
}
