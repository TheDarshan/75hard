import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId: string;
}

type LocalConfigModule = { default?: Partial<FirebaseRuntimeConfig> } & Partial<FirebaseRuntimeConfig>;

function loadLocalAppletConfig(): Partial<FirebaseRuntimeConfig> {
  const modules = import.meta.glob<LocalConfigModule>('../firebase-applet-config.json', {
    eager: true
  });
  const mod = Object.values(modules)[0];
  if (!mod) return {};
  return mod.default ?? mod;
}

function getFirebaseConfig(): FirebaseRuntimeConfig {
  const env = import.meta.env;
  const local = env.VITE_FIREBASE_API_KEY ? {} : loadLocalAppletConfig();

  const config: FirebaseRuntimeConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY || local.apiKey || '',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || local.authDomain || '',
    projectId: env.VITE_FIREBASE_PROJECT_ID || local.projectId || '',
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || local.storageBucket || '',
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || local.messagingSenderId || '',
    appId: env.VITE_FIREBASE_APP_ID || local.appId || '',
    firestoreDatabaseId: env.VITE_FIREBASE_DATABASE_ID || local.firestoreDatabaseId || ''
  };

  if (!config.apiKey || !config.projectId || !config.authDomain || !config.appId) {
    throw new Error(
      'Missing Firebase configuration. Set VITE_FIREBASE_* environment variables in your .env.local file or hosting platform.'
    );
  }

  return config;
}

const config = getFirebaseConfig();
export const app = getApps().length === 0 ? initializeApp(config) : getApp();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = config.firestoreDatabaseId
  ? getFirestore(app, config.firestoreDatabaseId)
  : getFirestore(app);

export function getDb() {
  return db;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
