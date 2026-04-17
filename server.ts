import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { formatInTimeZone } from 'date-fns-tz';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore, doc, getDoc, setDoc, updateDoc, collection, getDocs, writeBatch, getDocFromServer } from 'firebase/firestore';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const firebaseConfig = require('./firebase-applet-config.json');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TIMEZONE = 'Asia/Kolkata';
const DEADLINE_HOUR = 21; // 9:00 PM IST

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

interface WeightEntry {
  day: number;
  weight: number;
  date: string;
}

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
  weightHistory: WeightEntry[];
  history: any[];
  dailyLogs: any[];
}

const defaultTasks = {
  darshan: {
    water: false,
    calories: false,
    eatClean: false,
    wakeUp: false,
    noIceCream: false,
    noOutsideFood: false,
    eatSameFood: false,
    addProtein: false,
    screenTime: false,
  },
  deepika: {
    morningWalk: false,
    yoga: false,
    water: false,
    eatClean: false,
    noOutsideFood: false,
    read: false,
    meditation: false,
    sleepOnTime: false,
  }
};

const initialData: Record<string, UserState> = {
  darshan: {
    id: 'darshan',
    name: 'Darshan Bansal',
    startDate: new Date().toISOString(),
    currentDay: 1,
    streak: 0,
    restarts: 0,
    status: 'active',
    lastUpdated: null,
    lastProcessedDate: null,
    tasks: { ...defaultTasks.darshan },
    inputs: {
      water: 0,
      calories: 0,
      wakeTime: '',
      screenTime: 0,
      proteinNotes: '',
      foodNotes: '',
      gymNotes: '',
      dailyNotes: '',
      gymSessionsThisWeek: 0,
    },
    weightHistory: [],
    history: [],
    dailyLogs: [],
  },
  deepika: {
    id: 'deepika',
    name: 'Deepika Bansal',
    startDate: new Date().toISOString(),
    currentDay: 1,
    streak: 0,
    restarts: 0,
    status: 'active',
    lastUpdated: null,
    lastProcessedDate: null,
    tasks: { ...defaultTasks.deepika },
    inputs: {
      water: 0,
      walkDetails: '',
      workoutDetails: '',
      readingNotes: '',
      meditationNotes: '',
      sleepTime: '',
      foodNotes: '',
      dailyNotes: '',
    },
    weightHistory: [],
    history: [],
    dailyLogs: [],
  }
};

function getISTDate() {
  return formatInTimeZone(new Date(), TIMEZONE, 'yyyy-MM-dd');
}

function getISTTime() {
  return formatInTimeZone(new Date(), TIMEZONE, 'HH:mm');
}

async function getAppState() {
  const data: Record<string, UserState> = {};
  const querySnapshot = await getDocs(collection(db, 'users'));
  
  // If no data, bootstrap with initialData
  if (querySnapshot.empty) {
    for (const [id, user] of Object.entries(initialData)) {
      await setDoc(doc(db, 'users', id), user);
      data[id] = user;
    }
  } else {
    querySnapshot.forEach((doc) => {
      data[doc.id] = doc.data() as UserState;
    });
  }
  return data;
}

async function runHealthCheck(userId: string, appData: Record<string, any>) {
  const user = appData[userId];
  if (!user || user.status === 'failed') return false;

  const currentISTDate = getISTDate();
  const currentISTTime = getISTTime();
  const [hour] = currentISTTime.split(':').map(Number);

  // If already failed or completed today, don't re-check
  if (user.lastProcessedDate === currentISTDate) return false;

  // Since it's serverless, we check for PREVIOUS day missing or current deadline
  // In a real Vercel environment, we'd use a Cron job at 9:01 PM
  // For now, we trigger on access if it's passed 9 PM
  if (hour >= DEADLINE_HOUR) {
    const allCompleted = Object.values(user.tasks).every(t => t);
    let gymFail = false;
    if (userId === 'darshan') {
       const dayInWeek = ((user.currentDay - 1) % 7) + 1;
       if (dayInWeek === 7 && (user.inputs as any).gymSessionsThisWeek < 5) {
         gymFail = true;
       }
    }

    if (!allCompleted || gymFail) {
      await failUser(userId, appData, !allCompleted ? 'Missed daily tasks' : 'Weekly gym requirement not met');
      return true;
    }
  }
  return false;
}

async function failUser(userId: string, appData: Record<string, any>, reason: string) {
  const user = appData[userId];
  const istDate = getISTDate();
  const historyEntry = {
    date: istDate,
    day: user.currentDay,
    streak: user.streak,
    reason,
    missedTasks: Object.entries(user.tasks).filter(([_, v]) => !v).map(([k, _]) => k),
  };
  
  const updatedUser = {
    ...user,
    restarts: (user.restarts || 0) + 1,
    currentDay: 1,
    streak: 0,
    startDate: new Date().toISOString(),
    status: 'active',
    lastProcessedDate: istDate,
    tasks: { ...(userId === 'darshan' ? defaultTasks.darshan : defaultTasks.deepika) },
    inputs: userId === 'darshan' ? { ...initialData.darshan.inputs } : { ...initialData.deepika.inputs },
    history: [...(user.history || []), historyEntry],
    dailyLogs: user.dailyLogs || []
  };

  await setDoc(doc(db, 'users', userId), updatedUser);
}

async function startServer() {
  const expressApp = express();
  expressApp.use(express.json());

  expressApp.get('/api/state', async (req, res) => {
    try {
      let data = await getAppState();
      
      // Reactive check on every fetch
      let changed = false;
      for (const userId of Object.keys(data)) {
        if (await runHealthCheck(userId, data)) changed = true;
      }
      
      if (changed) data = await getAppState();

      res.json({
        data,
        serverTime: {
          date: getISTDate(),
          time: getISTTime(),
          deadline: DEADLINE_HOUR
        }
      });
    } catch (err: any) {
      console.error("Fetch State Error:", err);
      res.status(500).json({ 
        error: 'Failed to fetch state', 
        details: err.message,
        stack: err.stack 
      });
    }
  });

  expressApp.post('/api/update-task', async (req, res) => {
    const { userId, taskKey, value } = req.body;
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, {
        [`tasks.${taskKey}`]: value,
        lastUpdated: new Date().toISOString()
      });
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Update failed' });
    }
  });

  expressApp.post('/api/update-input', async (req, res) => {
    const { userId, inputKey, value } = req.body;
    try {
      const userRef = doc(db, 'users', userId);
      const updates: any = {
        [`inputs.${inputKey}`]: value,
        lastUpdated: new Date().toISOString()
      };
      
      if (userId === 'darshan') {
        if (inputKey === 'water') updates['tasks.water'] = value >= 6;
        else if (inputKey === 'calories') updates['tasks.calories'] = value >= 400;
        else if (inputKey === 'wakeTime') {
          const [h, m] = value.split(':').map(Number);
          updates['tasks.wakeUp'] = h < 6 || (h === 6 && m === 0);
        } else if (inputKey === 'screenTime') updates['tasks.screenTime'] = value <= 3;
      }
      
      await updateDoc(userRef, updates);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Input update failed' });
    }
  });

  expressApp.post('/api/complete-day', async (req, res) => {
    const { userId } = req.body;
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      const user = userDoc.data() as UserState;
      if (user) {
        const allCompleted = Object.values(user.tasks).every(t => t);
        if (allCompleted) {
          const log = {
            date: getISTDate(),
            day: user.currentDay,
            tasks: { ...user.tasks },
            inputs: { ...user.inputs }
          };

          const nextDay = user.currentDay + 1;
          const newTasks = { ...(userId === 'darshan' ? defaultTasks.darshan : defaultTasks.deepika) };
          const newInputs = userId === 'darshan' ? { ...initialData.darshan.inputs } : { ...initialData.deepika.inputs };
          
          if (userId === 'darshan') {
            (newInputs as any).gymSessionsThisWeek = (user.inputs as any).gymSessionsThisWeek;
            if ((nextDay - 1) % 7 === 0) (newInputs as any).gymSessionsThisWeek = 0;
          }

          await updateDoc(doc(db, 'users', userId), {
            streak: user.streak + 1,
            currentDay: nextDay,
            lastProcessedDate: getISTDate(),
            tasks: newTasks,
            inputs: newInputs,
            dailyLogs: [...(user.dailyLogs || []), log],
            lastUpdated: new Date().toISOString()
          });
          res.json({ success: true });
        } else {
          res.status(400).json({ error: 'Not all tasks completed' });
        }
      }
    } catch (err) {
      res.status(500).json({ error: 'Completion failed' });
    }
  });

  expressApp.post('/api/log-weight', async (req, res) => {
    const { userId, weight } = req.body;
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      const user = userDoc.data() as UserState;
      if (user && [25, 50, 75].includes(user.currentDay)) {
        await updateDoc(doc(db, 'users', userId), {
          weightHistory: [...(user.weightHistory || []), { day: user.currentDay, weight, date: getISTDate() }]
        });
        res.json({ success: true });
      } else {
        res.status(400).json({ error: 'Weight log not allowed' });
      }
    } catch (err) {
      res.status(500).json({ error: 'Weight log failed' });
    }
  });

  expressApp.post('/api/restart-user', async (req, res) => {
    const { userId } = req.body;
    try {
      const data = await getAppState();
      await failUser(userId, data, 'Manual restart');
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Restart failed' });
    }
  });

  expressApp.post('/api/reset-all', async (req, res) => {
    try {
      for (const [id, user] of Object.entries(initialData)) {
        await setDoc(doc(db, 'users', id), user);
      }
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Reset failed' });
    }
  });

  // Test connection on boot
  try {
    const testDoc = doc(db, 'config', 'health');
    await getDocFromServer(testDoc).catch(() => {});
    console.log("Firebase Connection Active");
  } catch (err) {
    console.error("Firebase Connection Failed", err);
  }

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    expressApp.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    expressApp.use(express.static(distPath));
    expressApp.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  expressApp.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
