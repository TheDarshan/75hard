import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { formatInTimeZone } from 'date-fns-tz';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs } from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TIMEZONE = 'Asia/Kolkata';
const DEADLINE_HOUR = 21;
const DB_ID = "ai-studio-00ca0420-ba06-433c-a8c8-c6707eccc778";

const DEFAULT_CONFIG = {
  projectId: "gen-lang-client-0447337807",
  appId: "1:228025972299:web:9140551b2be9388fffffce",
  apiKey: "AIzaSyDPLBMeyaMlIERVa_nJRK9yNFg6qlNZn7I",
  authDomain: "gen-lang-client-0447337807.firebaseapp.com",
  firestoreDatabaseId: DB_ID,
  storageBucket: "gen-lang-client-0447337807.firebasestorage.app",
  messagingSenderId: "228025972299"
};

function getFirebaseConfig() {
  return {
    apiKey: process.env.VITE_FIREBASE_API_KEY || DEFAULT_CONFIG.apiKey,
    authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || DEFAULT_CONFIG.authDomain,
    projectId: process.env.VITE_FIREBASE_PROJECT_ID || DEFAULT_CONFIG.projectId,
    storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || DEFAULT_CONFIG.storageBucket,
    messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || DEFAULT_CONFIG.messagingSenderId,
    appId: process.env.VITE_FIREBASE_APP_ID || DEFAULT_CONFIG.appId,
    firestoreDatabaseId: process.env.VITE_FIREBASE_DATABASE_ID || DEFAULT_CONFIG.firestoreDatabaseId
  };
}

let _db: any;
function getDb() {
  if (!_db) {
    const config = getFirebaseConfig();
    const app = getApps().length === 0 ? initializeApp(config) : getApp();
    _db = getFirestore(app, config.firestoreDatabaseId);
  }
  return _db;
}

const expressApp = express();
expressApp.use(express.json());

const defaultTasks = {
  darshan: { water: false, calories: false, eatClean: false, wakeUp: false, noIceCream: false, noOutsideFood: false, eatSameFood: false, addProtein: false, screenTime: false },
  deepika: { morningWalk: false, yoga: false, water: false, eatClean: false, noOutsideFood: false, read: false, meditation: false, sleepOnTime: false }
};

const initialData: any = {
  darshan: { id: 'darshan', name: 'Darshan Bansal', startDate: new Date().toISOString(), currentDay: 1, streak: 0, restarts: 0, status: 'active', lastUpdated: null, lastProcessedDate: null, tasks: { ...defaultTasks.darshan }, inputs: { water: 0, calories: 0, wakeTime: '', screenTime: 0, proteinNotes: '', foodNotes: '', gymNotes: '', dailyNotes: '', gymSessionsThisWeek: 0 }, weightHistory: [], history: [], dailyLogs: [] },
  deepika: { id: 'deepika', name: 'Deepika Bansal', startDate: new Date().toISOString(), currentDay: 1, streak: 0, restarts: 0, status: 'active', lastUpdated: null, lastProcessedDate: null, tasks: { ...defaultTasks.deepika }, inputs: { water: 0, walkDetails: '', workoutDetails: '', readingNotes: '', meditationNotes: '', sleepTime: '', foodNotes: '', dailyNotes: '' }, weightHistory: [], history: [], dailyLogs: [] }
};

function getISTDate() { return formatInTimeZone(new Date(), TIMEZONE, 'yyyy-MM-dd'); }
function getISTTime() { return formatInTimeZone(new Date(), TIMEZONE, 'HH:mm'); }

async function getAppState() {
  const db = getDb();
  const data: any = {};
  const querySnapshot = await getDocs(collection(db, 'users'));
  querySnapshot.forEach((doc) => { data[doc.id] = doc.data(); });
  for (const id of ['darshan', 'deepika']) {
    if (!data[id]) {
        await setDoc(doc(db, 'users', id), initialData[id]);
        data[id] = initialData[id];
    }
  }
  return data;
}

async function runHealthCheck(uId: string, d: any) {
  const u = d[uId];
  if (!u || u.status === 'failed') return false;
  const istDate = getISTDate();
  const [h] = getISTTime().split(':').map(Number);
  if (u.lastProcessedDate === istDate) return false;
  if (h >= DEADLINE_HOUR) {
    const all = Object.values(u.tasks).every(t => t);
    let gF = false;
    if (uId === 'darshan' && ((u.currentDay - 1) % 7) + 1 === 7 && u.inputs.gymSessionsThisWeek < 5) gF = true;
    if (!all || gF) {
      const db = getDb();
      const up = { ...u, restarts: (u.restarts || 0) + 1, currentDay: 1, streak: 0, startDate: new Date().toISOString(), status: 'active', lastProcessedDate: istDate, tasks: { ...(uId === 'darshan' ? defaultTasks.darshan : defaultTasks.deepika) }, inputs: uId === 'darshan' ? { ...initialData.darshan.inputs } : { ...initialData.deepika.inputs }, history: [...(u.history || []), { date: istDate, day: u.currentDay, streak: u.streak, reason: !all ? 'Tasks' : 'Gym' }], dailyLogs: u.dailyLogs || [] };
      await setDoc(doc(db, 'users', uId), up);
      return true;
    }
  }
  return false;
}

expressApp.get('/api/state', async (req, res) => {
  try {
    let d = await getAppState();
    let ch = false;
    for (const uId of Object.keys(d)) { if (await runHealthCheck(uId, d)) ch = true; }
    if (ch) d = await getAppState();
    res.json({ data: d, serverTime: { date: getISTDate(), time: getISTTime(), deadline: DEADLINE_HOUR } });
  } catch (err: any) { res.status(500).json({ error: 'F', details: err.message }); }
});

expressApp.post('/api/update-task', async (req, res) => {
  const { userId, taskKey, value } = req.body;
  try { await updateDoc(doc(getDb(), 'users', userId), { [`tasks.${taskKey}`]: value, lastUpdated: new Date().toISOString() }); res.json({ s: true }); }
  catch (err: any) { res.status(500).json({ e: err.message }); }
});

expressApp.post('/api/update-input', async (req, res) => {
  const { userId, inputKey, value } = req.body;
  try {
    const db = getDb();
    const up: any = { [`inputs.${inputKey}`]: value, lastUpdated: new Date().toISOString() };
    if (userId === 'darshan') {
      if (inputKey === 'water') up['tasks.water'] = value >= 6;
      else if (inputKey === 'calories') up['tasks.calories'] = value >= 400;
      else if (inputKey === 'wakeTime') { const [h, m] = value.split(':').map(Number); up['tasks.wakeUp'] = h < 6 || (h === 6 && m === 0); }
      else if (inputKey === 'screenTime') up['tasks.screenTime'] = value <= 3;
    }
    await updateDoc(doc(db, 'users', userId), up); res.json({ s: true });
  } catch (err: any) { res.status(500).json({ e: err.message }); }
});

expressApp.post('/api/complete-day', async (req, res) => {
  const { userId } = req.body;
  try {
    const db = getDb();
    const uDoc = await getDoc(doc(db, 'users', userId));
    const u: any = uDoc.data();
    if (u && Object.values(u.tasks).every(t => t)) {
      const nD = u.currentDay + 1;
      const nI = userId === 'darshan' ? { ...initialData.darshan.inputs, gymSessionsThisWeek: (nD - 1) % 7 === 0 ? 0 : u.inputs.gymSessionsThisWeek } : { ...initialData.deepika.inputs };
      await updateDoc(doc(db, 'users', userId), { streak: u.streak + 1, currentDay: nD, lastProcessedDate: getISTDate(), tasks: { ...(userId === 'darshan' ? defaultTasks.darshan : defaultTasks.deepika) }, inputs: nI, dailyLogs: [...(u.dailyLogs || []), { date: getISTDate(), day: u.currentDay, tasks: u.tasks, inputs: u.inputs }], lastUpdated: new Date().toISOString() });
      res.json({ s: true });
    } else { res.status(400).json({ e: 'NC' }); }
  } catch (err: any) { res.status(500).json({ e: err.message }); }
});

expressApp.post('/api/log-weight', async (req, res) => {
  const { userId, weight } = req.body;
  try {
    const db = getDb();
    const uDoc = await getDoc(doc(db, 'users', userId));
    const u: any = uDoc.data();
    if (u) {
      await updateDoc(doc(db, 'users', userId), {
        weightHistory: [...(u.weightHistory || []), { date: getISTDate(), weight, day: u.currentDay }],
        lastUpdated: new Date().toISOString()
      });
      res.json({ s: true });
    } else res.status(404).json({ e: 'U' });
  } catch (err: any) { res.status(500).json({ e: err.message }); }
});

expressApp.post('/api/reset-all', async (req, res) => {
  try {
    const db = getDb();
    for (const id of ['darshan', 'deepika']) { await setDoc(doc(db, 'users', id), initialData[id]); }
    res.json({ s: true });
  } catch (err: any) { res.status(500).json({ e: err.message }); }
});

expressApp.post('/api/restart-user', async (req, res) => {
  const { userId } = req.body;
  try {
    const db = getDb();
    if (initialData[userId]) {
      await setDoc(doc(db, 'users', userId), { ...initialData[userId], startDate: new Date().toISOString() });
      res.json({ s: true });
    } else res.status(404).json({ e: 'U' });
  } catch (err: any) { res.status(500).json({ e: err.message }); }
});

if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  const setupVite = async () => {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    expressApp.use(vite.middlewares);
  };
  setupVite();
} else if (!process.env.VERCEL) {
  expressApp.use(express.static(path.join(process.cwd(), 'dist')));
  expressApp.get('*', (req, res) => res.sendFile(path.join(process.cwd(), 'dist/index.html')));
}

export default expressApp;

if (!process.env.VERCEL) {
  const PORT = Number(process.env.PORT) || 3000;
  expressApp.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
}
