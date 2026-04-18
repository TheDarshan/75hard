/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  User, 
  History as HistoryIcon, 
  Settings as SettingsIcon, 
  Gavel, 
  Bell, 
  LogOut, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  Droplets,
  Flame,
  Utensils,
  Moon,
  BookOpen,
  Footprints,
  Dumbbell
} from 'lucide-react';

type Screen = 'dashboard' | 'darshan' | 'deepika' | 'history' | 'rules' | 'settings';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');
  const [appState, setAppState] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [notificationSettings, setNotificationSettings] = useState(() => {
    const saved = localStorage.getItem('75hard_notifications');
    return saved ? JSON.parse(saved) : {
      enabled: true,
      reminderSentDate: null,
      warningSentDate: null
    };
  });

  useEffect(() => {
    localStorage.setItem('75hard_notifications', JSON.stringify(notificationSettings));
  }, [notificationSettings]);

  const sendNotification = (title: string, body: string) => {
    // 1. Try Browser Notification
    let browserSent = false;
    if (("Notification" in window) && Notification.permission === "granted") {
      try {
        new Notification(title, { body, icon: "/favicon.ico" });
        browserSent = true;
      } catch (e) {
        console.warn("Browser notification failed:", e);
      }
    }

    // 2. Always show in-app notification as fallback/supplement
    setToast({ message: `${title}: ${body}`, type: 'success' });
    setTimeout(() => setToast(null), 8000);
    
    return browserSent;
  };

  const fetchData = async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error(`Server Error: ${res.status}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAppState(data);
      setError(null);
      setLoading(false);
    } catch (err: any) {
      console.error('Error fetching state:', err);
      setError(err.message || "Connection Failed");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!appState || !notificationSettings.enabled) return;

    const { time, date } = appState.serverTime;
    const [h, m] = time.split(':').map(Number);

    // 8:45 PM Warning
    if (h === 20 && m >= 45 && notificationSettings.warningSentDate !== date) {
      sendNotification("75 Hard Check-In Reminder", "15 minutes left! Fill your tasks now to avoid restart.");
      setNotificationSettings(s => ({ ...s, warningSentDate: date }));
    }
    
    // 9:00 PM Deadline
    if (h === 21 && m === 0 && notificationSettings.reminderSentDate !== date) {
      sendNotification("75 Hard Deadline", "Challenge status updated. Check your progress.");
      setNotificationSettings(s => ({ ...s, reminderSentDate: date }));
    }
  }, [appState?.serverTime?.time, notificationSettings.enabled]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-[var(--ink)] rounded-full animate-spin"></div>
          <p className="text-[var(--ink-muted)] font-medium tracking-widest text-[10px] uppercase">Initializing Discipline...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-8">
        <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--line)] p-12 rounded-2xl shadow-xl text-center space-y-6">
          <div className="w-16 h-16 bg-red-50 text-[var(--fail)] rounded-full flex items-center justify-center mx-auto border border-red-100">
            <AlertCircle size={32} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black uppercase tracking-tight">System Link Failed</h2>
            <p className="text-[var(--ink-muted)] text-sm font-medium">{error}</p>
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="w-full btn-primary-minimal py-3 flex items-center justify-center gap-2"
          >
            Reconnect Protocol
          </button>
        </div>
      </div>
    );
  }

  if (!appState) return null;

  const renderScreen = () => {
    switch (currentScreen) {
      case 'dashboard': return <Dashboard appState={appState} setCurrentScreen={setCurrentScreen} />;
      case 'darshan': return <UserDetail user={appState.data.darshan} serverTime={appState.serverTime} fetchData={fetchData} setToast={setToast} />;
      case 'deepika': return <UserDetail user={appState.data.deepika} serverTime={appState.serverTime} fetchData={fetchData} setToast={setToast} />;
      case 'history': return <History data={appState.data} />;
      case 'rules': return <Rules />;
      case 'settings': return <Settings appState={appState} fetchData={fetchData} notificationSettings={notificationSettings} setNotificationSettings={setNotificationSettings} />;
      default: return <Dashboard appState={appState} setCurrentScreen={setCurrentScreen} />;
    }
  };

  const anyTasksPending = appState ? (!Object.values(appState.data.darshan.tasks).every(t => t) || !Object.values(appState.data.deepika.tasks).every(t => t)) : false;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] antialiased font-sans">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className={`fixed bottom-10 left-1/2 z-[100] px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 border ${
              toast.type === 'success' ? 'bg-[var(--ink)] text-white border-white/10' : 'bg-white text-[var(--fail)] border-[var(--line)]'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 size={18} className="text-[var(--success)]" /> : <AlertCircle size={18} />}
            <span className="text-xs font-bold uppercase tracking-widest">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Nav */}
      <header className="fixed top-0 left-0 w-full h-16 bg-[var(--surface)] border-b border-[var(--line)] z-50 px-8 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <span className="text-xl font-extrabold tracking-tight uppercase">75 Hard Tracker</span>
            <span className="badge-minimal">IST / PROD</span>
          </div>
          <nav className="hidden lg:flex items-center gap-1">
            <NavBtn label="Dashboard" active={currentScreen === 'dashboard'} onClick={() => setCurrentScreen('dashboard')} />
            <NavBtn label="Darshan" active={currentScreen === 'darshan'} onClick={() => setCurrentScreen('darshan')} />
            <NavBtn label="Deepika" active={currentScreen === 'deepika'} onClick={() => setCurrentScreen('deepika')} />
            <NavBtn label="History" active={currentScreen === 'history'} onClick={() => setCurrentScreen('history')} />
            <NavBtn label="Rules" active={currentScreen === 'rules'} onClick={() => setCurrentScreen('rules')} />
            <NavBtn label="Settings" active={currentScreen === 'settings'} onClick={() => setCurrentScreen('settings')} />
          </nav>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-4 text-sm text-[var(--ink-muted)]">
            <div className="flex items-center gap-1">
              Current: <span className="font-mono text-[var(--ink)] font-semibold">{appState.serverTime.time} IST</span>
            </div>
            <div className="flex items-center gap-1">
              Today: <span className="font-mono text-[var(--ink)] font-semibold">{appState.serverTime.date}</span>
            </div>
          </div>
          <button 
            onClick={() => setCurrentScreen('dashboard')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-[var(--ink-muted)] relative"
          >
            <Bell size={18} />
            {anyTasksPending && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[var(--fail)] rounded-full border-2 border-[var(--surface)]"></span>
            )}
          </button>
          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center border border-[var(--line)]">
            <User size={16} className="text-[var(--ink-muted)]" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-12 px-8 max-w-7xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile Nav */}
      <div className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 bg-[var(--surface)] border border-[var(--line)] rounded-2xl px-4 py-2 flex items-center justify-around gap-2 shadow-xl z-50 w-[90%]">
        <MobileNavIcon icon={<LayoutDashboard size={20}/>} active={currentScreen === 'dashboard'} onClick={() => setCurrentScreen('dashboard')} />
        <MobileNavIcon icon={<User size={20}/>} active={currentScreen === 'darshan'} onClick={() => setCurrentScreen('darshan')} />
        <MobileNavIcon icon={<HistoryIcon size={20}/>} active={currentScreen === 'history'} onClick={() => setCurrentScreen('history')} />
        <MobileNavIcon icon={<SettingsIcon size={20}/>} active={currentScreen === 'settings'} onClick={() => setCurrentScreen('settings')} />
      </div>
    </div>
  );
}

// Sub-components

function NavBtn({ label, active, onClick }: { label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${active ? 'bg-gray-100 text-[var(--ink)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'}`}
    >
      {label}
    </button>
  );
}

function MobileNavIcon({ icon, active, onClick }: { icon: React.ReactNode, active: boolean, onClick: () => void }) {
  return (
    <button onClick={onClick} className={`p-3 rounded-xl transition-all ${active ? 'bg-gray-100 text-[var(--ink)]' : 'text-gray-400'}`}>
      {icon}
    </button>
  );
}

function Dashboard({ appState, setCurrentScreen }: { appState: any, setCurrentScreen: (s: Screen) => void }) {
  if (!appState || !appState.data || !appState.data.darshan || !appState.data.deepika) {
    return (
      <div className="min-h-[400px] flex items-center justify-center border border-dashed border-[var(--line)] rounded-xl">
        <p className="text-[var(--ink-muted)] text-sm uppercase tracking-widest font-bold">Synchronizing Protocol Data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-5xl md:text-6xl font-black tracking-tight uppercase">Dashboard</h1>
          <p className="text-[var(--ink-muted)] font-medium tracking-wide uppercase">Consistently Disciplined.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-[var(--line)] border border-[var(--line)] rounded-xl overflow-hidden shadow-sm">
        <UserCard user={appState.data.darshan} onClick={() => setCurrentScreen('darshan')} />
        <UserCard user={appState.data.deepika} onClick={() => setCurrentScreen('deepika')} />
      </div>

      <div className="bg-[var(--surface)] border border-[var(--line)] p-10 rounded-2xl shadow-sm">
        <div className="flex items-center gap-4 mb-10 border-b border-[var(--line)] pb-6">
          <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center border border-[var(--line)]">
            <Gavel size={24} className="text-[var(--ink)]" />
          </div>
          <div>
            <h3 className="text-xl font-bold uppercase tracking-tight">Challenge Protocol</h3>
            <p className="text-[var(--ink-muted)] text-sm">Non-negotiable guidelines for 75 days.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <RuleItem num="01" text="Complete all mandatory daily tasks. No deviations, no shortcuts, no exceptions." />
          <RuleItem num="02" text="Failure to complete even a single task means an immediate restart to Day 1." />
          <RuleItem num="03" text="Daily deadline is strictly 9:00 PM IST. Tasks must be logged and verified by this time." />
          <RuleItem num="04" text="Gym goals are personal but non-negotiable (Darshan: 5x/week)." />
          <RuleItem num="05" text="Mutual accountability: Partners must verify each other's completion status." />
          <RuleItem num="06" text="If one person fails, it is highly encouraged for both to restart." />
        </div>
      </div>
    </div>
  );
}

function UserCard({ user, onClick }: { user: any, onClick: () => void }) {
  const progress = Math.min(100, (user.currentDay / 75) * 100);
  const allTasksDone = Object.values(user.tasks).every(t => t);

  return (
    <div 
      onClick={onClick}
      className="bg-[var(--surface)] p-10 relative overflow-hidden group cursor-pointer hover:bg-gray-50 transition-all flex flex-col justify-between min-h-[400px]"
    >
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <h2 className="text-3xl font-extrabold tracking-tight">{user.name}</h2>
          <p className="text-xs text-[var(--ink-muted)] uppercase tracking-wider font-semibold">Started {new Date(user.startDate).toLocaleDateString()}</p>
        </div>
        <div className="text-right">
          <div className="text-5xl font-black text-[var(--accent)] tracking-tighter leading-none">{user.currentDay}</div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-[var(--ink-muted)] mt-1">Current Day</div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
            <span className="text-[var(--ink)]">Overall Progress</span>
            <span className="text-[var(--ink-muted)]">{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-[var(--accent)] rounded-full transition-all duration-1000" 
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl border border-[var(--line)]">
          {allTasksDone ? (
            <div className="w-8 h-8 rounded-full bg-[var(--success)] flex items-center justify-center text-white">
              <CheckCircle2 size={16} />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-[var(--fail)] flex items-center justify-center text-white animate-pulse">
              <Clock size={16} />
            </div>
          )}
          <div className="flex-1">
            <p className="text-xs font-bold uppercase tracking-widest">{allTasksDone ? 'Task Protocol Met' : 'Tasks Pending'}</p>
            <p className="text-[10px] text-[var(--ink-muted)] mt-0.5">{allTasksDone ? 'Ready for next day.' : 'Complete all metrics before 9 PM IST.'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6 text-[10px] border-t border-[var(--line)] pt-8 mt-4">
        <Stat label="Total Restarts" val={user.restarts} />
        <Stat label="Best Streak" val={`${user.streak} Days`} />
        <Stat label="Status" val={user.status} color={user.status === 'active' ? 'text-[var(--success)]' : 'text-[var(--fail)]'} />
      </div>
    </div>
  );
}

function Stat({ label, val, color = 'text-[var(--ink)]' }: { label: string, val: any, color?: string }) {
  return (
    <div>
      <span className="text-[var(--ink-muted)] block mb-1 uppercase tracking-widest">{label}</span>
      <span className={`font-bold uppercase ${color}`}>{val}</span>
    </div>
  );
}

function RuleItem({ num, text }: { num: string, text: string }) {
  return (
    <div className="flex items-start gap-4">
      <span className="text-[var(--ink-muted)] font-mono font-bold mt-1 text-xs">{num}</span>
      <p className="text-[var(--ink)] leading-relaxed text-sm font-medium">{text}</p>
    </div>
  );
}

function UserDetail({ user, serverTime, fetchData, setToast }: { user: any, serverTime: any, fetchData: () => void, setToast: (t: any) => void }) {
  const updateTask = async (key: string, val: boolean) => {
    // Optimistic UI update
    const originalValue = user.tasks[key];
    user.tasks[key] = val;
    fetchData(); // Trigger immediate local refresh

    try {
      const res = await fetch('/api/update-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, taskKey: key, value: val })
      });
      if (!res.ok) throw new Error();
      fetchData();
    } catch (e) {
      user.tasks[key] = originalValue;
      fetchData();
      setToast({ message: "Network error. Reverting change.", type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const updateInput = async (key: string, val: any) => {
    try {
      await fetch('/api/update-input', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, inputKey: key, value: val })
      });
      fetchData();
    } catch (err: any) {
      console.error(err);
    }
  };

  const completeDay = async () => {
    const res = await fetch('/api/complete-day', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id })
    });
    if (res.ok) {
      setToast({ message: "Discipline enforced. Day Logged.", type: 'success' });
      setTimeout(() => setToast(null), 3000);
      fetchData();
    } else {
      const errorData = await res.json();
      setToast({ message: errorData.error || "Mission Failed.", type: 'error' });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const weightRequired = [25, 50, 75].includes(user.currentDay);
  const lastWeight = user.weightHistory[user.weightHistory.length - 1];
  const allTasksDone = Object.values(user.tasks).every(t => t);

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 pb-12 border-b border-[var(--line)]">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
             <h1 className="text-4xl font-extrabold tracking-tight">{user.name}</h1>
             <span className="badge-minimal">DAY {user.currentDay}</span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs font-bold uppercase tracking-widest text-[var(--ink-muted)]">
            <span className="flex items-center gap-2"><Clock size={14}/> Today: {serverTime.date}</span>
            <span className="flex items-center gap-2"><CheckCircle2 size={14}/> Status: {allTasksDone ? 'Ready' : 'In Progress'}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-3 w-full md:w-auto">
          <button 
            onClick={completeDay}
            className="btn-primary-minimal w-full md:w-48 py-3 text-sm flex items-center justify-center gap-2"
          >
            Submit Day Log
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <section className="lg:col-span-8 space-y-12">
          <div className="space-y-6">
            <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[var(--ink-muted)]">Checklist Protocol</h2>
            <div className="flex flex-col gap-2">
              {Object.keys(user.tasks).map(taskKey => (
                <React.Fragment key={taskKey}>
                  <CheckItem 
                    label={taskKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} 
                    checked={!!user.tasks[taskKey]} 
                    onChange={(v) => updateTask(taskKey, v)}
                    disabled={['water', 'calories', 'wakeUp', 'screenTime'].includes(taskKey) && user.id === 'darshan'}
                    value={['water', 'calories', 'wakeUp', 'screenTime'].includes(taskKey) ? `${user.inputs[taskKey]}${taskKey === 'water' ? 'L' : taskKey === 'calories' ? 'kcal' : taskKey === 'screenTime' ? 'h' : ''}` : undefined}
                  />
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[var(--ink-muted)]">Daily Metrics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputBlock icon={<Droplets size={16}/>} label="Water Intake (L)" val={user.inputs.water} onChange={(v) => updateInput('water', parseFloat(v))} type="number" />
              {user.id === 'darshan' ? (
                <>
                  <InputBlock icon={<Flame size={16}/>} label="Kcal Burned" val={user.inputs.calories} onChange={(v) => updateInput('calories', parseInt(v))} type="number" />
                  <InputBlock icon={<Clock size={16}/>} label="Wake Time" val={user.inputs.wakeTime} onChange={(v) => updateInput('wakeTime', v)} type="time" />
                  <InputBlock icon={<Moon size={16}/>} label="Screen Time (H)" val={user.inputs.screenTime} onChange={(v) => updateInput('screenTime', parseFloat(v))} type="number" />
                </>
              ) : (
                <>
                  <InputBlock icon={<Footprints size={16}/>} label="Walk Details" val={user.inputs.walkDetails} onChange={(v) => updateInput('walkDetails', v)} />
                  <InputBlock icon={<Dumbbell size={16}/>} label="Workout Info" val={user.inputs.workoutDetails} onChange={(v) => updateInput('workoutDetails', v)} />
                  <InputBlock icon={<Moon size={16}/>} label="Sleep Time" val={user.inputs.sleepTime} onChange={(v) => updateInput('sleepTime', v)} type="time" />
                </>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <TextareaBlock label="Food Entry" val={user.inputs.foodNotes} onChange={(v) => updateInput('foodNotes', v)} />
               <TextareaBlock label="Daily Reflection" val={user.inputs.dailyNotes} onChange={(v) => updateInput('dailyNotes', v)} />
            </div>
          </div>
        </section>

        <aside className="lg:col-span-4 space-y-8">
          <div className="bg-[var(--surface)] p-8 rounded-xl border border-[var(--line)] shadow-sm space-y-6">
             <h3 className="text-[10px] font-bold uppercase tracking-widest text-[var(--ink-muted)]">Metric: Weight</h3>
             <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Last Record</span>
                <span className="font-mono font-bold">{lastWeight ? `${lastWeight.weight} kg` : '---'}</span>
             </div>
             {weightRequired ? (
               <div className="p-4 bg-red-50 rounded-lg border border-red-100 space-y-3">
                  <p className="text-[10px] font-bold text-red-600 uppercase tracking-wider">Required: Day {user.currentDay} Check-in</p>
                  <input 
                    type="number" 
                    step="0.1"
                    className="w-full bg-white border border-red-200 p-2 rounded text-lg font-bold text-center"
                    placeholder="00.0"
                    onBlur={(e) => {
                      fetch('/api/log-weight', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId: user.id, weight: parseFloat(e.target.value) })
                      }).then(fetchData);
                    }}
                  />
               </div>
             ) : (
               <div className="p-4 bg-gray-50 rounded-lg border border-[var(--line)] space-y-2">
                  <p className="text-[10px] uppercase font-bold text-[var(--ink-muted)]">Next Check-in</p>
                  <p className="font-bold text-sm">Day {[25, 50, 75].find(d => d > user.currentDay) || 75}</p>
               </div>
             )}
          </div>

          {user.id === 'darshan' && (
            <div className="bg-[var(--ink)] p-8 rounded-xl text-white space-y-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-bold uppercase tracking-widest opacity-60">Gym Routine</h3>
                <Dumbbell size={16} className="opacity-60" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black italic">{(user.inputs as any).gymSessionsThisWeek || 0}</span>
                <span className="text-xl font-bold opacity-40">/ 5</span>
              </div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className={`h-1.5 flex-1 rounded-sm ${i <= ((user.inputs as any).gymSessionsThisWeek || 0) ? 'bg-white' : 'bg-white/10'}`}></div>
                ))}
              </div>
              <button 
                onClick={() => updateInput('gymSessionsThisWeek', ((user.inputs as any).gymSessionsThisWeek || 0) + 1)}
                className="w-full py-2 bg-white/10 hover:bg-white/20 rounded border border-white/20 text-[10px] font-bold uppercase tracking-widest transition-colors"
               >
                 Register Session
               </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function CheckItem({ label, checked, onChange, disabled, value }: { label: string, checked: boolean, onChange: (v: boolean) => void, disabled?: boolean, value?: string }) {
  return (
    <div 
      onClick={() => !disabled && onChange(!checked)}
      className={`grid grid-cols-[24px_1fr_auto] items-center gap-4 p-3 border border-[var(--line)] rounded-lg cursor-pointer transition-all ${checked ? 'bg-[#F0FDF4] border-[#BBF7D0]' : 'bg-white hover:bg-gray-50'} ${disabled ? 'opacity-70' : ''}`}
    >
      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${checked ? 'bg-[var(--success)] border-[var(--success)]' : 'border-[var(--line)] bg-white'}`}>
        {checked && <CheckCircle2 size={12} className="text-white" strokeWidth={3} />}
      </div>
      <span className={`text-sm font-medium ${checked ? 'text-green-800' : 'text-[var(--ink)]'}`}>{label}</span>
      {value && <span className="bg-[#EFF6FF] text-[var(--accent)] font-mono text-[10px] px-2 py-0.5 rounded font-bold">{value}</span>}
      {disabled && !value && <Clock size={12} className="text-[var(--ink-muted)] opacity-40" />}
    </div>
  );
}

function InputBlock({ icon, label, val, onChange, type = "text" }: { icon: any, label: string, val: any, onChange: (v: any) => void, type?: string }) {
  const [localValue, setLocalValue] = useState(val);

  useEffect(() => {
    setLocalValue(val);
  }, [val]);

  useEffect(() => {
    const handler = setTimeout(() => {
      if (localValue !== val) {
        onChange(localValue);
      }
    }, 600);
    return () => clearTimeout(handler);
  }, [localValue]);

  return (
    <div className="p-4 bg-[var(--surface)] border border-[var(--line)] rounded-xl shadow-sm space-y-3">
      <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-[var(--ink-muted)] tracking-widest">
        {icon}
        {label}
      </div>
      <input 
        type={type}
        value={localValue || ''}
        onChange={(e) => setLocalValue(e.target.value)}
        className="w-full bg-gray-50 border-0 border-b border-[var(--line)] focus:border-[var(--accent)] focus:ring-0 text-[var(--ink)] font-mono font-bold text-lg p-2 transition-all rounded-t"
      />
    </div>
  );
}

function TextareaBlock({ label, val, onChange }: { label: string, val: any, onChange: (v: any) => void }) {
  const [localValue, setLocalValue] = useState(val);

  useEffect(() => {
    setLocalValue(val);
  }, [val]);

  useEffect(() => {
    const handler = setTimeout(() => {
      if (localValue !== val) {
        onChange(localValue);
      }
    }, 1000);
    return () => clearTimeout(handler);
  }, [localValue]);

  return (
    <div className="p-4 bg-[var(--surface)] border border-[var(--line)] rounded-xl shadow-sm space-y-3">
      <label className="text-[10px] uppercase font-bold text-[var(--ink-muted)] tracking-widest">{label}</label>
      <textarea 
        value={localValue || ''}
        onChange={(e) => setLocalValue(e.target.value)}
        rows={3}
        className="w-full bg-gray-50 border border-[var(--line)] focus:border-[var(--accent)] focus:ring-0 text-[var(--ink)] p-3 rounded text-sm transition-all resize-none"
        placeholder={`Log details...`}
      />
    </div>
  );
}

function History({ data }: { data: any }) {
  return (
    <div className="space-y-16">
      <header>
        <h1 className="text-5xl md:text-8xl font-black tracking-tight uppercase">Archive</h1>
        <p className="text-[var(--ink-muted)] text-lg uppercase tracking-widest mt-4">Record of your discipline</p>
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <UserHistory user={data.darshan} />
        <UserHistory user={data.deepika} />
      </div>
    </div>
  );
}

function UserHistory({ user }: { user: any }) {
  return (
    <div className="space-y-12">
      <div className="flex items-center gap-4 border-b border-[var(--line)] pb-4">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-[var(--ink)] border border-[var(--line)]">
          {user.name[0]}
        </div>
        <h2 className="text-xl font-black uppercase tracking-widest">{user.name}</h2>
      </div>

      {/* Daily Activity Logs */}
      <div className="space-y-6">
        <h3 className="text-sm font-bold uppercase tracking-widest text-[var(--ink-muted)]">Daily Activity Logs</h3>
        <div className="space-y-4">
          {!user.dailyLogs || user.dailyLogs.length === 0 ? (
            <p className="text-[var(--ink-muted)] italic text-sm">No days logged in current streak.</p>
          ) : (
            user.dailyLogs.map((log: any, i: number) => (
              <div key={i} className="bg-white p-6 rounded-xl border border-[var(--line)] shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black">Day {log.day}</span>
                    <span className="text-[10px] font-bold text-[var(--ink-muted)] uppercase">{log.date}</span>
                  </div>
                  <CheckCircle2 size={20} className="text-[var(--success)]" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-[8px] font-bold text-[var(--ink-muted)] uppercase tracking-widest">Water</p>
                    <p className="text-xs font-bold">{log.inputs.water} Litres</p>
                  </div>
                  {user.id === 'darshan' ? (
                     <div className="space-y-1">
                        <p className="text-[8px] font-bold text-[var(--ink-muted)] uppercase tracking-widest">Calories</p>
                        <p className="text-xs font-bold">{log.inputs.calories} kcal</p>
                     </div>
                  ) : (
                    <div className="space-y-1">
                        <p className="text-[8px] font-bold text-[var(--ink-muted)] uppercase tracking-widest">Steps/Walk</p>
                        <p className="text-xs font-bold">{log.inputs.walkDetails || 'Completed'}</p>
                     </div>
                  )}
                </div>
              </div>
            )).reverse()
          )}
        </div>
      </div>

      {/* Failure History */}
      <div className="space-y-6">
        <h3 className="text-sm font-bold uppercase tracking-widest text-[var(--fail)]">Failure Incident Reports</h3>
        <div className="space-y-4">
          {user.history.length === 0 ? (
            <p className="text-[var(--ink-muted)] italic text-sm">No recorded failures. Perfection is sustained.</p>
          ) : (
            user.history.map((entry: any, i: number) => (
              <div key={i} className="bg-[var(--bg)] p-6 rounded-xl border border-[var(--line)] space-y-4">
                 <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[var(--ink-muted)]">{entry.date}</span>
                      <h3 className="text-lg font-bold">Failed on Day {entry.day}</h3>
                    </div>
                    <span className="badge-minimal bg-[var(--fail)]">RESET</span>
                 </div>
                 <p className="text-xs text-[var(--ink-muted)] font-medium leading-relaxed">{entry.reason}</p>
                 {entry.missedTasks && entry.missedTasks.length > 0 && (
                   <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--line)]">
                     {entry.missedTasks.map((t: string) => (
                       <span key={t} className="bg-white text-[var(--ink-muted)] text-[8px] uppercase font-bold px-2 py-0.5 rounded border border-[var(--line)]">{t}</span>
                     ))}
                   </div>
                 )}
              </div>
            )).reverse()
          )}
        </div>
      </div>
    </div>
  );
}

function Rules() {
  return (
     <div className="max-w-4xl mx-auto space-y-16">
        <header className="text-center">
          <h1 className="text-5xl font-black uppercase tracking-tight">Challenge Manifesto</h1>
          <p className="text-[var(--ink-muted)] mt-4 uppercase tracking-[0.2em] font-medium">75 Hard Protocol</p>
          <div className="mt-8 flex justify-center">
             <div className="w-16 h-1 bg-[var(--ink)]"></div>
          </div>
        </header>

        <section className="space-y-12">
          <div className="flex items-center gap-4">
            <span className="text-4xl font-black text-gray-200">01</span>
            <h2 className="text-2xl font-black uppercase tracking-tight">The Basic Laws</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ManifestoItem title="No Deviation" text="Every task must be completed exactly as specified. No substitutes. No excuses." />
            <ManifestoItem title="Sync Deadline" text="The day ends strictly at 9:00 PM IST. Any task not logged by then counts as failure." />
            <ManifestoItem title="Total Reset" text="One miss = Day 1. There are no second chances in 75 Hard." />
            <ManifestoItem title="Visibility" text="Partners must be able to verify each other's completion and progress." />
          </div>
        </section>

        <section className="space-y-12">
           <div className="flex items-center gap-4">
            <span className="text-4xl font-black text-gray-200">02</span>
            <h2 className="text-2xl font-black uppercase tracking-tight">Individual Specs</h2>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
             <div className="space-y-6">
               <h3 className="text-xl font-bold border-l-4 border-[var(--ink)] pl-4">Darshan</h3>
               <ul className="space-y-4 text-sm text-[var(--ink-muted)] font-medium">
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> 6 Litres Water daily</li>
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> 400 kcal burned (Verified log)</li>
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> 6 AM Wake up (Pre-dawn focus)</li>
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> 5 Gym sessions per week (Mon-Sun)</li>
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> Sub 3-hour screen time</li>
               </ul>
             </div>
             <div className="space-y-6">
               <h3 className="text-xl font-bold border-l-4 border-[var(--ink)] pl-4">Deepika</h3>
               <ul className="space-y-4 text-sm text-[var(--ink-muted)] font-medium">
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> Morning walk & Yoga daily</li>
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> Regular reading & meditation</li>
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> Strict home-cooked clean diet</li>
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> Hydration targets met</li>
                 <li className="flex gap-3 items-start"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ink)] mt-1.5 shrink-0"></span> Sleep routine consistency</li>
               </ul>
             </div>
           </div>
        </section>
     </div>
  );
}

function ManifestoItem({ title, text }: { title: string, text: string }) {
  return (
    <div className="p-8 bg-[var(--surface)] border border-[var(--line)] rounded-xl shadow-sm">
      <h3 className="font-bold text-[var(--ink)] text-lg mb-3 tracking-tight">{title}</h3>
      <p className="text-[var(--ink-muted)] text-sm leading-relaxed font-medium">{text}</p>
    </div>
  );
}

function Settings({ appState, fetchData, notificationSettings, setNotificationSettings }: { appState: any, fetchData: () => void, notificationSettings: any, setNotificationSettings: any }) {
  const resetAll = async () => {
    if (window.confirm("ERASE ALL DATA? This cannot be undone.")) {
      await fetch('/api/reset-all', { method: 'POST' });
      fetchData();
      alert("System purged.");
    }
  };

  const manualRestart = async (userId: string) => {
    if (window.confirm(`Restart ${userId}'s challenge to Day 1?`)) {
      await fetch('/api/restart-user', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      fetchData();
    }
  };

  return (
    <div className="space-y-16">
      <header>
        <h1 className="text-5xl md:text-8xl font-black tracking-tight uppercase">Settings</h1>
        <p className="mt-4 text-[var(--ink-muted)] max-w-xl text-lg font-medium">Manage alerts and system parameters.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <section className="lg:col-span-8 space-y-12">
          <div className="bg-[var(--surface)] p-8 rounded-xl border border-[var(--line)] shadow-sm space-y-8">
             <div className="flex justify-between items-start">
               <div className="space-y-1">
                  <h2 className="text-sm font-bold uppercase tracking-widest flex items-center gap-3">
                    <Bell size={18} />
                    System Alerts
                  </h2>
                  <p className="text-[var(--ink-muted)] text-xs font-medium">Status reminders and deadline warnings.</p>
               </div>
               <span className={`badge-minimal ${notificationSettings.enabled ? 'bg-[var(--success)] shadow-lg shadow-green-100' : 'bg-gray-100 text-gray-400'}`}>
                 {notificationSettings.enabled ? 'ALERTS ON' : 'SILENCED'}
               </span>
             </div>
             
             <div className="pt-6 border-t border-[var(--line)] space-y-6">
                <ToggleRow 
                  label="Deadline Warnings" 
                  desc="Show alerts at 8:45 PM for incomplete protocol tasks."
                  active={notificationSettings.enabled} 
                  onChange={() => {
                    if (Notification.permission !== 'granted') {
                      Notification.requestPermission();
                    }
                    setNotificationSettings((s: any) => ({ ...s, enabled: !s.enabled }));
                  }} 
                />

                <div className="flex flex-col gap-4 p-4 bg-gray-50 rounded-xl border border-[var(--line)]">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-widest">Test Notifications</p>
                      <p className="text-[var(--ink-muted)] text-[8px] font-medium">Verify that alerts are working correctly.</p>
                    </div>
                    <button 
                      onClick={() => {
                        sendNotification("Protocol Sync Successful", "Notification systems are operational.");
                      }}
                      className="px-4 py-2 bg-white border border-[var(--line)] rounded-lg text-[8px] font-bold uppercase tracking-widest hover:bg-gray-50 transition-colors"
                    >
                      Send Test
                    </button>
                  </div>
                  
                  {(!("Notification" in window) || (window as any).Notification?.permission !== 'granted') && (
                    <div className="pt-4 border-t border-[var(--line)] space-y-2">
                       <p className="text-[9px] font-bold text-[var(--accent)] uppercase flex items-center gap-2">
                         <AlertCircle size={12} />
                         Browser Notification Restricted
                       </p>
                       <p className="text-[8px] text-[var(--ink-muted)] leading-relaxed">
                         The preview environment or your browser settings may block external notifications. 
                         For standard OS alerts, <strong>open the app in a new tab</strong> using the button in the top right.
                       </p>
                    </div>
                  )}
                </div>

                <div className="text-[8px] text-[var(--ink-muted)] font-medium leading-relaxed">
                  Note: Notifications require browser permission. If you don't see them, check your site settings. Current permission: <span className="uppercase font-bold text-[var(--ink)]">{typeof window !== 'undefined' ? (window as any).Notification?.permission : '---'}</span>
                </div>
             </div>
          </div>

          <div className="bg-[var(--surface)] p-8 rounded-xl border border-[var(--line)] shadow-sm space-y-8">
             <h2 className="text-sm font-black uppercase tracking-widest text-[var(--fail)] flex items-center gap-3">
               <AlertCircle size={18} />
               System Purge Console
             </h2>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <button 
                 onClick={() => manualRestart('darshan')}
                 className="btn-minimal text-left p-6 h-auto flex flex-col items-start gap-1 group"
               >
                 <span className="text-[10px] font-black uppercase tracking-wider text-[var(--ink-muted)]">Participant</span>
                 <span className="text-sm font-black uppercase tracking-widest">Restart: Darshan</span>
               </button>
               <button 
                 onClick={() => manualRestart('deepika')}
                 className="btn-minimal text-left p-6 h-auto flex flex-col items-start gap-1 group"
               >
                 <span className="text-[10px] font-black uppercase tracking-wider text-[var(--ink-muted)]">Participant</span>
                 <span className="text-sm font-black uppercase tracking-widest">Restart: Deepika</span>
               </button>
             </div>
             <div className="pt-6 border-t border-[var(--line)]">
              <button 
                  onClick={resetAll}
                  className="w-full py-4 bg-red-50 text-[var(--fail)] border border-red-100 rounded font-black text-xs uppercase tracking-[0.2em] transition-all hover:bg-red-100"
              >
                  Reset Entire Database
              </button>
             </div>
          </div>
        </section>

        <aside className="lg:col-span-4 space-y-8">
           <div className="bg-[var(--surface)] p-8 rounded-xl border border-[var(--line)] shadow-sm space-y-6">
              <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center border border-[var(--line)]">
                <Clock size={24} className="text-[var(--ink)]" />
              </div>
              <h2 className="font-black text-xs uppercase tracking-widest">Timezone Synchronization</h2>
              <div className="space-y-1">
                 <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black">IST-01</span>
                    <span className="badge-minimal bg-[var(--accent)] font-mono">UTC+5:30</span>
                 </div>
                 <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Server Clock Sync: Active</p>
              </div>
           </div>
        </aside>
      </div>
    </div>
  );
}

function ToggleRow({ label, desc, active, onChange }: { label: string, desc: string, active: boolean, onChange: () => void }) {
  return (
    <div className="flex items-center justify-between py-4">
      <div className="space-y-1">
        <p className="font-bold text-sm tracking-tight">{label}</p>
        <p className="text-xs text-[var(--ink-muted)] font-medium">{desc}</p>
      </div>
      <button 
        onClick={onChange}
        className={`w-11 h-6 rounded-full transition-all relative outline-none ${active ? 'bg-[var(--accent)] shadow-sm shadow-blue-200' : 'bg-gray-200'}`}
      >
        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${active ? 'left-6' : 'left-1'}`}></div>
      </button>
    </div>
  );
}
