import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const DEFAULT_CONFIG = {
  projectId: "gen-lang-client-0447337807",
  appId: "1:228025972299:web:9140551b2be9388fffffce",
  apiKey: "AIzaSyDPLBMeyaMlIERVa_nJRK9yNFg6qlNZn7I",
  authDomain: "gen-lang-client-0447337807.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-00ca0420-ba06-433c-a8c8-c6707eccc778",
  storageBucket: "gen-lang-client-0447337807.firebasestorage.app",
  messagingSenderId: "228025972299"
};

function getFirebaseConfig() {
  if (process.env.VITE_FIREBASE_API_KEY) {
    return {
      apiKey: process.env.VITE_FIREBASE_API_KEY,
      authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.VITE_FIREBASE_APP_ID,
      firestoreDatabaseId: process.env.VITE_FIREBASE_DATABASE_ID || DEFAULT_CONFIG.firestoreDatabaseId
    };
  }
  return DEFAULT_CONFIG;
}

let _db: any;

export function getDb() {
  if (!_db) {
    const config = getFirebaseConfig();
    const app = getApps().length === 0 ? initializeApp(config) : getApp();
    _db = getFirestore(app, config.firestoreDatabaseId);
  }
  return _db;
}
