import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { formatInTimeZone } from 'date-fns-tz';
import { getDb } from './src/firebase.js';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs } from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TIMEZONE = 'Asia/Kolkata';
const DEADLINE_HOUR = 21; // 9:00 PM IST

const expressApp = express();
expressApp.use(express.json());

interface UserState {
  id: string;
  name: string;
  startDate: string | null;
  currentDay: number;
  streak: number;
  restarts: number;
  status: 'active' | 'failed';
  lastUpdated: string | null;
  lastProcessedDate: string | null;
  tasks: Record<string, boolean>;
  inputs: Record<string, any>;
  weightHistory: any[];
  history: any[];
  dailyLogs: any[];
}

const defaultTasks = {
  darshan: { water: false, calories: false, eatClean: false, wakeUp: false, noIceCream: false, noOutsideFood: false, eatSameFood: false, addProtein: false, screenTime: false },
  deepika: { morningWalk: false, yoga: false, water: false, eatClean: false, noOutsideFood: false, read: false, meditation: false, sleepOnTime: false }
};

const initialData: Record<string, UserState> = {
  darshan: { id: 'darshan', name: 'Darshan Bansal', startDate: new Date().toISOString(), currentDay: 1, streak: 0, restarts: 0, status: 'active', lastUpdated: null, lastProcessedDate: null, tasks: { ...defaultTasks.darshan }, inputs: { water: 0, calories: 0, wakeTime: '', screenTime: 0, proteinNotes: '', foodNotes: '', gymNotes: '', dailyNotes: '', gymSessionsThisWeek: 0 }, weightHistory: [], history: [], dailyLogs: [] },
  deepika: { id: 'deepika', name: 'Deepika Bansal', startDate: new Date().toISOString(), currentDay: 1, streak: 0, restarts: 0, status: 'active', lastUpdated: null, lastProcessedDate: null, tasks: { ...defaultTasks.deepika }, inputs: { water: 0, walkDetails: '', workoutDetails: '', readingNotes: '', meditationNotes: '', sleepTime: '', foodNotes: '', dailyNotes: '' }, weightHistory: [], history: [], dailyLogs: [] }
};

function getISTDate() { return formatInTimeZone(new Date(), TIMEZONE, 'yyyy-MM-dd'); }
function getISTTime() { return formatInTimeZone(new Date(), TIMEZONE, 'HH:mm'); }

async function getAppState() {
  const db = getDb();
  const data: Record<string, UserState> = {};
  
  // Fetch existing users
  const querySnapshot = await getDocs(collection(db, 'users'));
  querySnapshot.forEach((doc) => {
    data[doc.id] = doc.data() as UserState;
  });

  // Aggressive bootstrapping: if EITHER core user is missing, create them
  const coreUsers = ['darshan', 'deepika'];
  for (const id of coreUsers) {
    if (!data[id]) {
        console.log(`Bootstrapping missing user: ${id}`);
        await setDoc(doc(db, 'users', id), initialData[id]);
        data[id] = initialData[id];
    }
  }

  return data;
}

async function runHealthCheck(userId: string, appData: Record<string, any>) {
  const user = appData[userId];
  if (!user || user.status === 'failed') return false;
  const currentISTDate = getISTDate();
  const currentISTTime = getISTTime();
  const [hour] = currentISTTime.split(':').map(Number);
  if (user.lastProcessedDate === currentISTDate) return false;
  if (hour >= DEADLINE_HOUR) {
    const allCompleted = Object.values(user.tasks).every(t => t);
    let gymFail = false;
    if (userId === 'darshan' && ((user.currentDay - 1) % 7) + 1 === 7 && (user.inputs as any).gymSessionsThisWeek < 5) gymFail = true;
    if (!allCompleted || gymFail) {
      await failUser(userId, appData, !allCompleted ? 'Missed tasks' : 'Gym fail');
      return true;
    }
  }
  return false;
}

async function failUser(userId: string, appData: Record<string, any>, reason: string) {
  const db = getDb();
  const user = appData[userId];
  const istDate = getISTDate();
  const updatedUser = { 
    ...user, restarts: (user.restarts || 0) + 1, currentDay: 1, streak: 0, startDate: new Date().toISOString(), status: 'active', lastProcessedDate: istDate,
    tasks: { ...(userId === 'darshan' ? defaultTasks.darshan : defaultTasks.deepika) },
    inputs: userId === 'darshan' ? { ...initialData.darshan.inputs } : { ...initialData.deepika.inputs },
    history: [...(user.history || []), { date: istDate, day: user.currentDay, streak: user.streak, reason }],
    dailyLogs: user.dailyLogs || [] 
  };
  await setDoc(doc(db, 'users', userId), updatedUser);
}

// Handlers
expressApp.get('/api/state', async (req, res) => {
  try {
    let data = await getAppState();
    let changed = false;
    for (const userId of Object.keys(data)) { if (await runHealthCheck(userId, data)) changed = true; }
    if (changed) data = await getAppState();
    res.json({ data, serverTime: { date: getISTDate(), time: getISTTime(), deadline: DEADLINE_HOUR } });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'Failed', details: err.message });
  }
});

expressApp.post('/api/update-task', async (req, res) => {
  const { userId, taskKey, value } = req.body;
  try {
    await updateDoc(doc(getDb(), 'users', userId), { [`tasks.${taskKey}`]: value, lastUpdated: new Date().toISOString() });
    res.json({ success: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

expressApp.post('/api/update-input', async (req, res) => {
  const { userId, inputKey, value } = req.body;
  try {
    const db = getDb();
    const updates: any = { [`inputs.${inputKey}`]: value, lastUpdated: new Date().toISOString() };
    if (userId === 'darshan') {
      if (inputKey === 'water') updates['tasks.water'] = value >= 6;
      else if (inputKey === 'calories') updates['tasks.calories'] = value >= 400;
      else if (inputKey === 'wakeTime') { const [h, m] = value.split(':').map(Number); updates['tasks.wakeUp'] = h < 6 || (h === 6 && m === 0); }
      else if (inputKey === 'screenTime') updates['tasks.screenTime'] = value <= 3;
    }
    await updateDoc(doc(db, 'users', userId), updates);
    res.json({ success: true });
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

expressApp.post('/api/complete-day', async (req, res) => {
  const { userId } = req.body;
  try {
    const db = getDb();
    const userDoc = await getDoc(doc(db, 'users', userId));
    const user = userDoc.data() as UserState;
    if (user && Object.values(user.tasks).every(t => t)) {
      const nextDay = user.currentDay + 1;
      const newInputs = userId === 'darshan' ? { ...initialData.darshan.inputs, gymSessionsThisWeek: (nextDay - 1) % 7 === 0 ? 0 : (user.inputs as any).gymSessionsThisWeek } : { ...initialData.deepika.inputs };
      await updateDoc(doc(db, 'users', userId), {
        streak: user.streak + 1, currentDay: nextDay, lastProcessedDate: getISTDate(),
        tasks: { ...(userId === 'darshan' ? defaultTasks.darshan : defaultTasks.deepika) },
        inputs: newInputs,
        dailyLogs: [...(user.dailyLogs || []), { date: getISTDate(), day: user.currentDay, tasks: user.tasks, inputs: user.inputs }],
        lastUpdated: new Date().toISOString()
      });
      res.json({ success: true });
    } else { res.status(400).json({ error: 'Not completed' }); }
  } catch (err: any) { res.status(500).json({ error: err.message }); }
});

// Vercel / Dev serving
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
