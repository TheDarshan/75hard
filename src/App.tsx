/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useRef } from 'react';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, testConnection } from './firebase';
import { UserState, UserProfile, UserTasks, UserInputs, AppUser } from './types';
import AuthScreen from './components/AuthScreen';
import OnboardingModal from './components/OnboardingModal';
import Navbar from './components/Navbar';
import ChecklistProtocol, { PROTOCOL_TASKS } from './components/ChecklistProtocol';
import DailyMetrics from './components/DailyMetrics';
import ProgressVisualizer from './components/ProgressVisualizer';
import RulesModal from './components/RulesModal';
import SettingsScreen from './components/SettingsScreen';
import { Shield, Clock, Flame, CheckCircle2, AlertTriangle } from 'lucide-react';
import { formatInTimeZone } from 'date-fns-tz';

const TIMEZONE = 'Asia/Kolkata';

const getKolkataTime = () => {
  const now = new Date();
  try {
    return {
      date: formatInTimeZone(now, TIMEZONE, 'yyyy-MM-dd'),
      time: formatInTimeZone(now, TIMEZONE, 'HH:mm')
    };
  } catch {
    return {
      date: now.toISOString().split('T')[0],
      time: now.toTimeString().slice(0, 5)
    };
  }
};

type Screen = 'dashboard' | 'progress' | 'rules' | 'settings';

const DEFAULT_TASKS: UserTasks = {
  diet: false,
  workout1: false,
  workout2Outdoors: false,
  water: false,
  reading: false,
  progressPic: false
};

const DEFAULT_INPUTS: UserInputs = {
  water: 0,
  caloriesBurned: 0,
  workout1Details: '',
  workout2Details: '',
  foodNotes: '',
  readingNotes: '',
  dailyNotes: '',
  wakeTime: '',
  sleepTime: '',
  screenTime: 0
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<AppUser | FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userState, setUserState] = useState<UserState | null>(null);
  const [stateLoading, setStateLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [completingDay, setCompletingDay] = useState(false);

  // Real-time Asia/Kolkata synchronized clock
  const [serverTime, setServerTime] = useState<{ date: string; time: string }>(getKolkataTime);

  // Periodic clock update
  useEffect(() => {
    const timer = setInterval(() => {
      setServerTime(getKolkataTime());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  // Unregister legacy service workers to prevent cached response issues or pattern errors
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister().catch(() => {});
        }
      }).catch(() => {});
    }
  }, []);

  // Notification configuration persisted in localStorage
  const [notificationSettings, setNotificationSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('75hard_notifications_config');
      return saved ? JSON.parse(saved) : {
        enabled: true,
        reminderSentDate: null,
        warningSentDate: null
      };
    } catch {
      return { enabled: true, reminderSentDate: null, warningSentDate: null };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('75hard_notifications_config', JSON.stringify(notificationSettings));
    } catch (e) {
      console.warn('Failed to save notification settings to localStorage', e);
    }
  }, [notificationSettings]);

  // Notification trigger helper
  const sendNotification = (title: string, body: string) => {
    let browserSent = false;
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: '/favicon.ico' });
        browserSent = true;
      } catch (e) {
        console.warn('Browser system notification blocked or error:', e);
      }
    }
    // Always display in-app toast notification as guaranteed fallback
    setToast({ message: `${title}: ${body}`, type: 'success' });
    setTimeout(() => setToast(null), 8000);
    return browserSent;
  };

  // Evening reminders at 8:45 PM and 9:00 PM
  useEffect(() => {
    if (!userState || !notificationSettings.enabled) return;

    const [h, m] = serverTime.time.split(':').map(Number);
    const today = serverTime.date;

    const uncompletedCount = PROTOCOL_TASKS.filter(t => !userState.tasks[t.key]).length;
    if (uncompletedCount === 0) return; // All tasks finished today

    // 8:45 PM Warning (20:45)
    if (h === 20 && m >= 45 && notificationSettings.warningSentDate !== today) {
      sendNotification(
        "75 Hard Warning", 
        `You still have ${uncompletedCount} tasks remaining! Complete them before midnight to maintain your streak.`
      );
      setNotificationSettings((s: any) => ({ ...s, warningSentDate: today }));
    }

    // 9:00 PM Urgent Alert (21:00)
    if (h === 21 && m === 0 && notificationSettings.reminderSentDate !== today) {
      sendNotification(
        "75 Hard Night Alert", 
        `Lock in! 75 Hard requires zero compromises. Check off your tasks now.`
      );
      setNotificationSettings((s: any) => ({ ...s, reminderSentDate: today }));
    }
  }, [serverTime.time, notificationSettings.enabled, userState?.tasks]);

  // Auth Listener
  useEffect(() => {
    const savedLocalUser = typeof window !== 'undefined' ? localStorage.getItem('75hard_local_user') : null;
    const savedLocalState = typeof window !== 'undefined' ? localStorage.getItem('75hard_local_state') : null;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);
        setAuthLoading(false);

        // Check if user document already exists in Firestore
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const snapshot = await getDoc(userDocRef);

          if (!snapshot.exists()) {
            setNeedsOnboarding(true);
            setStateLoading(false);
          } else {
            setUserState(snapshot.data() as UserState);
            setNeedsOnboarding(false);
            setStateLoading(false);
          }
        } catch (err) {
          console.error('Error fetching user document:', err);
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
          setStateLoading(false);
        }
      } else {
        // If not signed into Firebase, restore local user state if present
        if (savedLocalUser && savedLocalState) {
          try {
            const parsedUser = JSON.parse(savedLocalUser);
            const parsedState = JSON.parse(savedLocalState);
            setCurrentUser(parsedUser);
            setUserState(parsedState);
            setNeedsOnboarding(false);
            setStateLoading(false);
            setAuthLoading(false);
            return;
          } catch (e) {
            console.warn('Failed to parse local session', e);
          }
        }
        setCurrentUser(null);
        setUserState(null);
        setStateLoading(false);
        setNeedsOnboarding(false);
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Real-time snapshot listener once user is confirmed and onboarding is complete
  useEffect(() => {
    if (!currentUser || (currentUser as any).isLocal || needsOnboarding) return;

    const userDocRef = doc(db, 'users', currentUser.uid);
    const unsubscribeSnapshot = onSnapshot(
      userDocRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setUserState(snapshot.data() as UserState);
        }
      },
      (error) => {
        console.error('Firestore Snapshot Error:', error);
        handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}`);
      }
    );

    return () => unsubscribeSnapshot();
  }, [currentUser, needsOnboarding]);

  // Handle local user initialization (fallback when Firebase Auth is unconfigured or user chooses Local)
  const handleStartLocalUser = (name: string, email: string, profileData: Partial<UserProfile>) => {
    const localUid = 'local_' + Date.now();
    const localUser: AppUser = {
      uid: localUid,
      displayName: name.trim() || 'Athlete',
      email: email.trim() || 'athlete@local.vault',
      isLocal: true
    };

    const initialProfile: UserProfile = {
      age: profileData?.age || 25,
      height: profileData?.height || 175,
      weight: profileData?.weight || 75,
      bodyFat: profileData?.bodyFat || 18,
      gender: profileData?.gender || 'male',
      targetWaterLiters: profileData?.targetWaterLiters || 4.0,
      createdAt: new Date().toISOString()
    };

    const newState: UserState = {
      id: localUid,
      name: localUser.displayName || 'Athlete',
      email: localUser.email || '',
      profile: initialProfile,
      startDate: new Date().toISOString(),
      currentDay: 1,
      streak: 0,
      restarts: 0,
      status: 'active',
      lastUpdated: new Date().toISOString(),
      lastProcessedDate: serverTime.date,
      tasks: { ...DEFAULT_TASKS },
      inputs: { ...DEFAULT_INPUTS },
      weightHistory: [
        {
          day: 1,
          weight: initialProfile.weight,
          date: serverTime.date
        }
      ],
      history: [],
      dailyLogs: []
    };

    try {
      localStorage.setItem('75hard_local_user', JSON.stringify(localUser));
      localStorage.setItem('75hard_local_state', JSON.stringify(newState));
    } catch (e) {
      console.warn('Failed to save to localStorage', e);
    }

    setCurrentUser(localUser);
    setUserState(newState);
    setNeedsOnboarding(false);
    setStateLoading(false);
    setToast({ message: 'Account active in Local Secure Vault. Day 1 starts now!', type: 'success' });
  };

  // Handle initialization of UserState upon account creation or onboarding
  const handleCreateOrCompleteProfile = async (firebaseUser: FirebaseUser | AppUser, profileData?: Partial<UserProfile>) => {
    if ((firebaseUser as any).isLocal) {
      handleStartLocalUser(firebaseUser.displayName || 'Athlete', firebaseUser.email || '', profileData || {});
      return;
    }
    const userDocRef = doc(db, 'users', firebaseUser.uid);

    const initialProfile: UserProfile = {
      age: profileData?.age || 25,
      height: profileData?.height || 175,
      weight: profileData?.weight || 75,
      bodyFat: profileData?.bodyFat || 18,
      gender: profileData?.gender || 'male',
      targetWaterLiters: profileData?.targetWaterLiters || 4.0,
      createdAt: new Date().toISOString()
    };

    const newState: UserState = {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || 'Athlete',
      email: firebaseUser.email || '',
      profile: initialProfile,
      startDate: new Date().toISOString(),
      currentDay: 1,
      streak: 0,
      restarts: 0,
      status: 'active',
      lastUpdated: new Date().toISOString(),
      lastProcessedDate: serverTime.date,
      tasks: { ...DEFAULT_TASKS },
      inputs: { ...DEFAULT_INPUTS },
      weightHistory: [
        {
          day: 1,
          weight: initialProfile.weight,
          date: serverTime.date
        }
      ],
      history: [],
      dailyLogs: []
    };

    try {
      await setDoc(userDocRef, newState);
      setUserState(newState);
      setNeedsOnboarding(false);
      setToast({ message: 'Day 1 initialized. Lock in your discipline.', type: 'success' });
    } catch (err) {
      console.error('Error creating user profile in Firestore:', err);
      handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}`);
    }
  };

  // Toggle Task Handler (Optimistic with Firestore or Local sync)
  const handleToggleTask = async (taskKey: string, nextValue: boolean) => {
    if (!currentUser || !userState) return;

    const isLocal = !!(currentUser as any).isLocal;
    const nextTasks = { ...userState.tasks, [taskKey]: nextValue };
    const nextState: UserState = {
      ...userState,
      tasks: nextTasks,
      lastUpdated: new Date().toISOString()
    };
    setUserState(nextState);

    if (isLocal) {
      try {
        localStorage.setItem('75hard_local_state', JSON.stringify(nextState));
      } catch (e) {
        console.warn('Failed to save task to localStorage', e);
      }
      return;
    }

    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userDocRef, {
        [`tasks.${taskKey}`]: nextValue,
        lastUpdated: new Date().toISOString()
      });
    } catch (err) {
      console.error('Failed to update task in Firestore:', err);
      // Revert optimistic state on failure
      setUserState(prev => prev ? ({
        ...prev,
        tasks: { ...prev.tasks, [taskKey]: !nextValue }
      }) : null);
      setToast({ message: 'Network error updating task.', type: 'error' });
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  // Update Input Handler (Optimistic with debounced Firestore or Local sync)
  const handleUpdateInput = async (key: string, value: any) => {
    if (!currentUser || !userState) return;

    const isLocal = !!(currentUser as any).isLocal;
    const updatedInputs = { ...userState.inputs, [key]: value };
    const updatedTasks = { ...userState.tasks };

    // Auto check water task if target is reached
    if (key === 'water') {
      const target = userState.profile?.targetWaterLiters || 4.0;
      if (Number(value) >= target) {
        updatedTasks.water = true;
      }
    }

    const nextState: UserState = {
      ...userState,
      inputs: updatedInputs,
      tasks: updatedTasks,
      lastUpdated: new Date().toISOString()
    };
    setUserState(nextState);

    if (isLocal) {
      try {
        localStorage.setItem('75hard_local_state', JSON.stringify(nextState));
      } catch (e) {
        console.warn('Failed to save inputs to localStorage', e);
      }
      return;
    }

    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      const updates: any = {
        [`inputs.${key}`]: value,
        lastUpdated: new Date().toISOString()
      };

      if (key === 'water') {
        const target = userState.profile?.targetWaterLiters || 4.0;
        if (Number(value) >= target) {
          updates['tasks.water'] = true;
        }
      }

      await updateDoc(userDocRef, updates);
    } catch (err) {
      console.error('Failed to update input in Firestore:', err);
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  // Complete Day Handler
  const handleCompleteDay = async () => {
    if (!currentUser || !userState) return;

    const allDone = PROTOCOL_TASKS.every(t => !!userState.tasks[t.key]);
    if (!allDone) {
      setToast({ message: 'All 6 tasks must be conquered before submitting the day.', type: 'error' });
      return;
    }

    setCompletingDay(true);
    const isLocal = !!(currentUser as any).isLocal;
    const nextDay = userState.currentDay + 1;
    const nextStreak = userState.streak + 1;
    const isCompleted75 = userState.currentDay >= 75;

    const newDailyLog = {
      date: serverTime.date,
      day: userState.currentDay,
      tasks: { ...userState.tasks },
      inputs: { ...userState.inputs }
    };

    const nextState: UserState = {
      ...userState,
      currentDay: isCompleted75 ? 75 : nextDay,
      streak: nextStreak,
      status: isCompleted75 ? 'completed' : 'active',
      lastProcessedDate: serverTime.date,
      tasks: { ...DEFAULT_TASKS },
      inputs: { 
        ...DEFAULT_INPUTS,
        water: 0 
      },
      dailyLogs: [...(userState.dailyLogs || []), newDailyLog],
      lastUpdated: new Date().toISOString()
    };

    if (isLocal) {
      setUserState(nextState);
      try {
        localStorage.setItem('75hard_local_state', JSON.stringify(nextState));
      } catch (e) {
        console.warn('Failed to save state to localStorage', e);
      }
      setToast({ 
        message: isCompleted75 
          ? "YOU DID IT! 75 HARD COMPLETED. A NEW STANDARD IS FORGED." 
          : `Day ${userState.currentDay} Conquered! Day ${nextDay} unlocked. Keep pressing forward.`, 
        type: 'success' 
      });
      setCompletingDay(false);
      return;
    }

    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userDocRef, {
        currentDay: isCompleted75 ? 75 : nextDay,
        streak: nextStreak,
        status: isCompleted75 ? 'completed' : 'active',
        lastProcessedDate: serverTime.date,
        tasks: { ...DEFAULT_TASKS },
        inputs: { 
          ...DEFAULT_INPUTS,
          water: 0 
        },
        dailyLogs: [...(userState.dailyLogs || []), newDailyLog],
        lastUpdated: new Date().toISOString()
      });

      setUserState(nextState);
      setToast({ 
        message: isCompleted75 
          ? "YOU DID IT! 75 HARD COMPLETED. A NEW STANDARD IS FORGED." 
          : `Day ${userState.currentDay} Conquered! Day ${nextDay} unlocked. Keep pressing forward.`, 
        type: 'success' 
      });
    } catch (err: any) {
      console.error('Failed to complete day:', err);
      setToast({ message: err.message || 'Failed to complete day.', type: 'error' });
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    } finally {
      setCompletingDay(false);
    }
  };

  // Log Weight Check-in
  const handleLogWeight = async (weightValue: number) => {
    if (!currentUser || !userState) return;

    const isLocal = !!(currentUser as any).isLocal;
    const newEntry = {
      day: userState.currentDay,
      weight: weightValue,
      date: serverTime.date
    };
    const updatedHistory = [...(userState.weightHistory || []), newEntry];
    const nextState: UserState = {
      ...userState,
      profile: {
        ...userState.profile,
        weight: weightValue
      },
      weightHistory: updatedHistory,
      lastUpdated: new Date().toISOString()
    };
    setUserState(nextState);

    if (isLocal) {
      try {
        localStorage.setItem('75hard_local_state', JSON.stringify(nextState));
      } catch (e) {
        console.warn('Failed to save weight to localStorage', e);
      }
      setToast({ message: `Weight recorded: ${weightValue} kg.`, type: 'success' });
      return;
    }

    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userDocRef, {
        'profile.weight': weightValue,
        weightHistory: updatedHistory,
        lastUpdated: new Date().toISOString()
      });

      setToast({ message: `Weight recorded: ${weightValue} kg.`, type: 'success' });
    } catch (err: any) {
      console.error('Failed to log weight:', err);
      setToast({ message: 'Failed to record weight.', type: 'error' });
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  // Update Profile Biometrics
  const handleUpdateProfile = async (newProfile: UserProfile) => {
    if (!currentUser || !userState) return;

    const isLocal = !!(currentUser as any).isLocal;
    const nextState: UserState = {
      ...userState,
      profile: newProfile,
      lastUpdated: new Date().toISOString()
    };
    setUserState(nextState);

    if (isLocal) {
      try {
        localStorage.setItem('75hard_local_state', JSON.stringify(nextState));
      } catch (e) {
        console.warn('Failed to save profile to localStorage', e);
      }
      setToast({ message: 'Profile updated in Local Vault.', type: 'success' });
      return;
    }

    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userDocRef, {
        profile: newProfile,
        lastUpdated: new Date().toISOString()
      });
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
      throw err;
    }
  };

  // Restart Challenge
  const handleRestartChallenge = async (reason: string) => {
    if (!currentUser || !userState) return;

    const isLocal = !!(currentUser as any).isLocal;
    const restartRecord = {
      date: serverTime.date,
      day: userState.currentDay,
      streak: userState.streak,
      reason: reason || 'Protocol violation'
    };

    const nextState: UserState = {
      ...userState,
      currentDay: 1,
      streak: 0,
      restarts: (userState.restarts || 0) + 1,
      status: 'active',
      startDate: new Date().toISOString(),
      tasks: { ...DEFAULT_TASKS },
      inputs: { ...DEFAULT_INPUTS },
      history: [...(userState.history || []), restartRecord],
      lastUpdated: new Date().toISOString()
    };
    setUserState(nextState);

    if (isLocal) {
      try {
        localStorage.setItem('75hard_local_state', JSON.stringify(nextState));
      } catch (e) {
        console.warn('Failed to save restart to localStorage', e);
      }
      setToast({ message: 'Protocol reset. Day 1 starts today.', type: 'success' });
      return;
    }

    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userDocRef, {
        currentDay: 1,
        streak: 0,
        restarts: (userState.restarts || 0) + 1,
        status: 'active',
        startDate: new Date().toISOString(),
        tasks: { ...DEFAULT_TASKS },
        inputs: { ...DEFAULT_INPUTS },
        history: [...(userState.history || []), restartRecord],
        lastUpdated: new Date().toISOString()
      });
    } catch (err: any) {
      console.error('Failed to restart challenge:', err);
      handleFirestoreError(err, OperationType.UPDATE, `users/${currentUser.uid}`);
      throw err;
    }
  };

  // Sign Out
  const handleSignOut = async () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('75hard_local_user');
        localStorage.removeItem('75hard_local_state');
      }
      setCurrentUser(null);
      setUserState(null);
      await signOut(auth).catch(() => {});
      setToast({ message: 'Signed out securely.', type: 'success' });
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

  // Send Test Notification
  const handleSendTestNotification = () => {
    sendNotification(
      '75 Hard Test Alert', 
      'Notifications are operational. You will receive evening check-in reminders.'
    );
  };

  // Pending tasks calculation
  const pendingTasksCount = userState 
    ? PROTOCOL_TASKS.filter(t => !userState.tasks[t.key]).length 
    : 0;

  // Render Loading Screen
  if (authLoading || (currentUser && stateLoading)) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-[var(--ink)] rounded-full animate-spin"></div>
          <p className="text-[var(--ink-muted)] font-mono tracking-widest text-xs uppercase font-bold">
            Synchronizing 75 Hard Secure Vault...
          </p>
        </div>
      </div>
    );
  }

  // If user is not logged in, show AuthScreen
  if (!currentUser) {
    return (
      <>
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 max-w-sm p-4 bg-white border border-[var(--line)] shadow-xl rounded-xl flex items-start gap-3">
            <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'}`} />
            <span className="text-xs font-bold text-[var(--ink)]">{toast.message}</span>
          </div>
        )}
        <AuthScreen 
          onCompleteProfileNeeded={(user, profile) => handleCreateOrCompleteProfile(user, profile)}
          onStartLocalMode={handleStartLocalUser}
          setToast={setToast}
        />
      </>
    );
  }

  // If user is logged in but has no document (e.g. fresh Google Sign-in), show OnboardingModal
  if (needsOnboarding) {
    return (
      <>
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 max-w-sm p-4 bg-white border border-[var(--line)] shadow-xl rounded-xl flex items-start gap-3">
            <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'}`} />
            <span className="text-xs font-bold text-[var(--ink)]">{toast.message}</span>
          </div>
        )}
        <OnboardingModal
          userName={currentUser.displayName || ''}
          onSaveProfile={(profile) => handleCreateOrCompleteProfile(currentUser, profile)}
        />
      </>
    );
  }

  if (!userState) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col text-[var(--ink)]">
      {/* Navigation Bar */}
      <Navbar
        userState={userState}
        currentScreen={currentScreen}
        setCurrentScreen={setCurrentScreen}
        onSignOut={handleSignOut}
        pendingTasksCount={pendingTasksCount}
      />

      {/* Toast Alert */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md p-4 bg-white border border-[var(--line)] shadow-2xl rounded-xl flex items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'}`} />
            <span className="text-xs font-bold text-[var(--ink)]">{toast.message}</span>
          </div>
          <button 
            onClick={() => setToast(null)}
            className="text-xs text-gray-400 hover:text-gray-600 font-mono ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentScreen === 'dashboard' && (
          <div className="space-y-8">
            {/* Greeting & Date Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200/80">
              <div>
                <h1 className="text-2xl font-black uppercase tracking-tight text-[var(--ink)]">
                  Welcome, {userState.name}
                </h1>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Age: <strong className="text-[var(--ink)] font-mono">{userState.profile?.age}</strong> | 
                  Weight: <strong className="text-[var(--ink)] font-mono">{userState.profile?.weight} kg</strong> | 
                  Est Body Fat: <strong className="text-[var(--ink)] font-mono">{userState.profile?.bodyFat}%</strong>
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono font-bold text-[var(--ink-muted)]">
                <span className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-[var(--line)] shadow-2xs">
                  <Clock size={14} className="text-amber-500" />
                  Date: {serverTime.date}
                </span>
                <span className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-[var(--line)] shadow-2xs">
                  <Shield size={14} className="text-emerald-500" />
                  Private Vault
                </span>
              </div>
            </div>

            {/* Two Column Layout: Protocol Checklist & Daily Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <section className="lg:col-span-6 space-y-6">
                <ChecklistProtocol
                  userState={userState}
                  onToggleTask={handleToggleTask}
                  onCompleteDay={handleCompleteDay}
                  completingDay={completingDay}
                />
              </section>

              <section className="lg:col-span-6 space-y-6">
                <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs">
                  <h2 className="text-lg font-black uppercase tracking-tight text-[var(--ink)] mb-1">
                    Daily Metrics & Logs
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)] mb-5">
                    Real-time debounced entries. Changes are automatically synchronized to your private cloud storage.
                  </p>
                  <DailyMetrics
                    userState={userState}
                    onUpdateInput={handleUpdateInput}
                  />
                </div>
              </section>
            </div>
          </div>
        )}

        {currentScreen === 'progress' && (
          <ProgressVisualizer
            userState={userState}
            onLogWeight={handleLogWeight}
          />
        )}

        {currentScreen === 'rules' && (
          <RulesModal />
        )}

        {currentScreen === 'settings' && (
          <SettingsScreen
            userState={userState}
            onUpdateProfile={handleUpdateProfile}
            onRestartChallenge={handleRestartChallenge}
            onSignOut={handleSignOut}
            notificationSettings={notificationSettings}
            setNotificationSettings={setNotificationSettings}
            onSendTestNotification={handleSendTestNotification}
            setToast={setToast}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--line)] py-6 bg-white text-center text-xs text-[var(--ink-muted)]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>75 Hard Discipline Protocol — Zero compromises, zero excuses.</span>
          <span className="font-mono text-[11px] text-gray-400">
            Encrypted & isolated per user • Firebase Firestore ABAC
          </span>
        </div>
      </footer>
    </div>
  );
}
