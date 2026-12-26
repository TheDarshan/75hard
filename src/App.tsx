import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  onAuthStateChanged,
  signOut,
  deleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  EmailAuthProvider,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { UnitSystem, UserInputs, UserProfile, UserState, UserTasks } from './types';
import AuthScreen from './components/AuthScreen';
import EmailVerificationScreen from './components/EmailVerificationScreen';
import OnboardingModal from './components/OnboardingModal';
import Navbar, { Screen } from './components/Navbar';
import ChecklistProtocol, { PROTOCOL_TASKS } from './components/ChecklistProtocol';
import DailyMetrics from './components/DailyMetrics';
import ProgressVisualizer from './components/ProgressVisualizer';
import RulesModal from './components/RulesModal';
import SettingsScreen from './components/SettingsScreen';
import LegalModal, { LegalDocumentType } from './components/LegalModal';
import DeleteAccountModal from './components/DeleteAccountModal';
import ErrorBoundary from './components/ErrorBoundary';
import { Clock, Flame, Calendar, AlertTriangle, RotateCcw } from 'lucide-react';
import { detectBrowserTimezone, getLocalDateTime, sanitizeText } from './utils/unitsAndTime';
import { Analytics } from '@vercel/analytics/react';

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

const PENDING_PROFILE_PREFIX = '75hard_pending_profile_';
const THEME_STORAGE_KEY = '75hard_theme';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [userState, setUserState] = useState<UserState | null>(null);
  const [stateLoading, setStateLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentScreen, setCurrentScreen] = useState<Screen>('dashboard');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [completingDay, setCompletingDay] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocumentType | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((next: { message: string; type: 'success' | 'error' } | null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(next);
    if (next) {
      toastTimerRef.current = setTimeout(() => setToast(null), 6000);
    }
  }, []);

  // Remove any legacy Local Vault keys from older app versions
  useEffect(() => {
    try {
      localStorage.removeItem('75hard_local_user');
      localStorage.removeItem('75hard_local_state');
    } catch {
      // ignore
    }
  }, []);

  // Clean up any stale service workers
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => r.unregister().catch(() => {})))
        .catch(() => {});
    }
  }, []);

  const activeTimezone = userState?.profile?.timezone || detectBrowserTimezone();
  const unitSystem: UnitSystem = userState?.profile?.unitSystem || 'metric';

  // Live local-timezone clock
  const [localClock, setLocalClock] = useState(() => getLocalDateTime(activeTimezone));

  useEffect(() => {
    setLocalClock(getLocalDateTime(activeTimezone));
    const timer = setInterval(() => {
      setLocalClock(getLocalDateTime(activeTimezone));
    }, 15000);
    return () => clearInterval(timer);
  }, [activeTimezone]);

  // Notification preferences stored locally (UI-only preference)
  const [notificationSettings, setNotificationSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('75hard_notifications_config');
      return saved
        ? JSON.parse(saved)
        : { enabled: true, reminderSentDate: null, warningSentDate: null };
    } catch {
      return { enabled: true, reminderSentDate: null, warningSentDate: null };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('75hard_notifications_config', JSON.stringify(notificationSettings));
    } catch {
      // ignore
    }
  }, [notificationSettings]);

  const sendNotification = useCallback(
    (title: string, body: string) => {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(title, { body, icon: '/favicon.svg' });
        } catch {
          // fall back to toast
        }
      }
      showToast({ message: `${title}: ${body}`, type: 'success' });
    },
    [showToast]
  );

  // Evening reminders at 8:45 PM & 9:00 PM in the user's own local timezone
  useEffect(() => {
    if (!userState || !notificationSettings.enabled) return;

    const [h, m] = localClock.time.split(':').map(Number);
    const today = localClock.date;
    const remaining = PROTOCOL_TASKS.filter((t) => !userState.tasks?.[t.key]).length;
    if (remaining === 0) return;

    if (h === 20 && m >= 45 && notificationSettings.warningSentDate !== today) {
      sendNotification(
        '75 Hard reminder',
        `${remaining} ${remaining === 1 ? 'task' : 'tasks'} left today. Finish before midnight in ${activeTimezone}.`
      );
      setNotificationSettings((s: any) => ({ ...s, warningSentDate: today }));
    }

    if (h === 21 && m === 0 && notificationSettings.reminderSentDate !== today) {
      sendNotification('75 Hard final call', 'Complete your remaining tasks to protect your streak.');
      setNotificationSettings((s: any) => ({ ...s, reminderSentDate: today }));
    }
  }, [
    localClock.time,
    localClock.date,
    notificationSettings.enabled,
    notificationSettings.warningSentDate,
    notificationSettings.reminderSentDate,
    userState,
    activeTimezone,
    sendNotification
  ]);

  // Helper to create initial user document once email is verified
  const createUserDocument = useCallback(
    async (user: FirebaseUser, profileData: UserProfile, explicitName?: string) => {
      const userDocRef = doc(db, 'users', user.uid);
      const clock = getLocalDateTime(profileData.timezone);
      const startingWeight = profileData.startingWeight ?? profileData.weight;

      const safeName = sanitizeText((explicitName || user.displayName || user.email?.split('@')[0] || 'Athlete').trim(), 128);
      const safeEmail = sanitizeText((user.email || '').trim(), 128);

      const newState: UserState = {
        id: user.uid,
        name: safeName || 'Athlete',
        email: safeEmail,
        profile: {
          age: Math.round(profileData.age),
          height: Math.round(profileData.height * 10) / 10,
          weight: Math.round(profileData.weight * 10) / 10,
          startingWeight: Math.round(startingWeight * 10) / 10,
          bodyFat: Number(profileData.bodyFat),
          gender: profileData.gender || 'other',
          targetWaterLiters: Math.round((profileData.targetWaterLiters || 4.0) * 100) / 100,
          unitSystem: profileData.unitSystem || 'metric',
          timezone: profileData.timezone || detectBrowserTimezone(),
          createdAt: profileData.createdAt || new Date().toISOString()
        },
        startDate: new Date().toISOString(),
        currentDay: 1,
        streak: 0,
        restarts: 0,
        status: 'active',
        lastUpdated: new Date().toISOString(),
        lastProcessedDate: clock.date,
        tasks: { ...DEFAULT_TASKS },
        inputs: { ...DEFAULT_INPUTS },
        weightHistory: [
          {
            day: 1,
            weight: Math.round(startingWeight * 10) / 10,
            date: clock.date
          }
        ],
        history: [],
        dailyLogs: []
      };

      try {
        await setDoc(userDocRef, newState);
        sessionStorage.removeItem(`${PENDING_PROFILE_PREFIX}${user.uid}`);
        setUserState(newState);
        setNeedsOnboarding(false);
        setStateLoading(false);
        setLoadError(null);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
      }
    },
    []
  );

  // Load user record once verified
  const loadVerifiedUserState = useCallback(
    async (user: FirebaseUser) => {
      setStateLoading(true);
      setLoadError(null);
      try {
        const userDocRef = doc(db, 'users', user.uid);
        const snapshot = await getDoc(userDocRef);

        if (snapshot.exists()) {
          setUserState(snapshot.data() as UserState);
          setNeedsOnboarding(false);
          setStateLoading(false);
          return;
        }

        // Check if user completed signup step 2 right before verifying their email
        const pendingRaw = sessionStorage.getItem(`${PENDING_PROFILE_PREFIX}${user.uid}`);
        if (pendingRaw) {
          const pending = JSON.parse(pendingRaw) as { profile: UserProfile; displayName?: string };
          await createUserDocument(user, pending.profile, pending.displayName);
          return;
        }

        setNeedsOnboarding(true);
        setStateLoading(false);
      } catch (err: any) {
        console.error('Failed loading user profile:', err);
        setLoadError(
          err?.message?.toLowerCase().includes('permission')
            ? 'Permission denied while reading your account. Please make sure your email is verified and try again.'
            : 'Unable to reach your cloud records right now. Please check your connection and try again.'
        );
        setStateLoading(false);
      }
    },
    [createUserDocument]
  );

  // Auth listener (strictly verified cloud accounts only)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentUser(null);
        setEmailVerified(false);
        setUserState(null);
        setNeedsOnboarding(false);
        setLoadError(null);
        setStateLoading(false);
        setAuthLoading(false);
        return;
      }

      setCurrentUser(user);
      const isGoogle = user.providerData.some((p) => p.providerId === 'google.com');
      const verified = user.emailVerified || isGoogle;
      setEmailVerified(verified);
      setAuthLoading(false);

      if (!verified) {
        setStateLoading(false);
        return;
      }

      await loadVerifiedUserState(user);
    });

    return () => unsubscribe();
  }, [loadVerifiedUserState]);

  // Real-time Firestore listener (only for verified, onboarded cloud users)
  useEffect(() => {
    if (!currentUser || !emailVerified || needsOnboarding || loadError) return;

    const userDocRef = doc(db, 'users', currentUser.uid);
    const unsubscribeSnapshot = onSnapshot(
      userDocRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setUserState(snapshot.data() as UserState);
        }
      },
      (error) => {
        console.error('Firestore snapshot error:', error);
        setLoadError('Live sync interrupted. Please reload or sign in again.');
      }
    );

    return () => unsubscribeSnapshot();
  }, [currentUser, emailVerified, needsOnboarding, loadError]);

  // Called by AuthScreen right after email/password signup (user is unverified at this moment)
  const handleSignupProfileReady = async (
    user: FirebaseUser,
    profile: UserProfile,
    displayName: string
  ) => {
    try {
      sessionStorage.setItem(
        `${PENDING_PROFILE_PREFIX}${user.uid}`,
        JSON.stringify({ profile, displayName })
      );
    } catch {
      // If sessionStorage is unavailable, OnboardingModal will collect it cleanly after verification
    }
  };

  // Called after user clicks "I've verified — Continue"
  const handleEmailVerified = async () => {
    const user = auth.currentUser;
    if (!user) return;
    setEmailVerified(true);
    await loadVerifiedUserState(user);
  };

  const handleToggleTask = async (taskKey: string, nextValue: boolean) => {
    if (!currentUser || !userState) return;

    const nextTasks = { ...userState.tasks, [taskKey]: nextValue };
    setUserState((prev) =>
      prev ? { ...prev, tasks: nextTasks, lastUpdated: new Date().toISOString() } : prev
    );

    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        [`tasks.${taskKey}`]: nextValue,
        lastUpdated: new Date().toISOString()
      });
    } catch (err) {
      showToast({ message: 'Failed to save task update. Please retry.', type: 'error' });
      // Revert optimistic state
      setUserState((prev) =>
        prev ? { ...prev, tasks: { ...prev.tasks, [taskKey]: !nextValue } } : prev
      );
      console.error('Task toggle failed:', err);
    }
  };

  const handleUpdateInput = async (key: string, value: any) => {
    if (!currentUser || !userState) return;

    const sanitizedValue =
      typeof value === 'string' ? sanitizeText(value, 1500) : value;

    const updatedTasks = { ...userState.tasks };
    if (key === 'water') {
      const target = userState.profile?.targetWaterLiters || 4.0;
      if (Number(sanitizedValue) >= target) {
        updatedTasks.water = true;
      }
    }

    setUserState((prev) =>
      prev
        ? {
            ...prev,
            inputs: { ...prev.inputs, [key]: sanitizedValue },
            tasks: updatedTasks,
            lastUpdated: new Date().toISOString()
          }
        : prev
    );

    try {
      const payload: Record<string, any> = {
        [`inputs.${key}`]: sanitizedValue,
        lastUpdated: new Date().toISOString()
      };
      if (key === 'water' && updatedTasks.water !== userState.tasks.water) {
        payload['tasks.water'] = updatedTasks.water;
      }
      await updateDoc(doc(db, 'users', currentUser.uid), payload);
    } catch (err) {
      showToast({ message: 'Could not sync your latest entry.', type: 'error' });
      console.error('Input update failed:', err);
    }
  };

  const handleCompleteDay = async () => {
    if (!currentUser || !userState) return;
    const allDone = PROTOCOL_TASKS.every((t) => !!userState.tasks?.[t.key]);
    if (!allDone) {
      showToast({ message: 'Complete all 6 daily tasks before finishing the day.', type: 'error' });
      return;
    }

    setCompletingDay(true);
    try {
      const isCompleted75 = userState.currentDay >= 75;
      const nextDay = isCompleted75 ? 75 : userState.currentDay + 1;
      const nextStreak = userState.streak + 1;
      const newDailyLog = {
        date: localClock.date,
        day: userState.currentDay,
        tasks: { ...userState.tasks },
        inputs: { ...userState.inputs }
      };
      const updatedLogs = [...(userState.dailyLogs || []), newDailyLog].slice(-100);

      await updateDoc(doc(db, 'users', currentUser.uid), {
        currentDay: nextDay,
        streak: nextStreak,
        status: isCompleted75 ? 'completed' : 'active',
        lastProcessedDate: localClock.date,
        tasks: { ...DEFAULT_TASKS },
        inputs: { ...DEFAULT_INPUTS },
        dailyLogs: updatedLogs,
        lastUpdated: new Date().toISOString()
      });

      showToast({
        message: isCompleted75
          ? 'Day 75 complete. You finished 75 Hard.'
          : `Day ${userState.currentDay} complete. Day ${nextDay} is now active.`,
        type: 'success'
      });
    } catch (err) {
      console.error('Complete day error:', err);
      showToast({ message: 'Failed to advance day. Please try again.', type: 'error' });
    } finally {
      setCompletingDay(false);
    }
  };

  const handleLogWeight = async (weightKg: number) => {
    if (!currentUser || !userState) return;
    const startingWeight =
      userState.profile.startingWeight ??
      userState.weightHistory?.[0]?.weight ??
      userState.profile.weight;

    const newEntry = {
      day: userState.currentDay,
      weight: weightKg,
      date: localClock.date
    };
    const updatedHistory = [...(userState.weightHistory || []), newEntry].slice(-150);

    await updateDoc(doc(db, 'users', currentUser.uid), {
      'profile.weight': weightKg,
      'profile.startingWeight': startingWeight,
      weightHistory: updatedHistory,
      lastUpdated: new Date().toISOString()
    });

    showToast({ message: 'Weight check-in saved.', type: 'success' });
  };

  const handleUpdateProfile = async (newProfile: UserProfile) => {
    if (!currentUser || !userState) return;
    const safeProfile: UserProfile = {
      ...newProfile,
      startingWeight:
        userState.profile.startingWeight ??
        userState.weightHistory?.[0]?.weight ??
        userState.profile.weight
    };
    await updateDoc(doc(db, 'users', currentUser.uid), {
      profile: safeProfile,
      lastUpdated: new Date().toISOString()
    });
    showToast({ message: 'Settings updated.', type: 'success' });
  };

  const handleRestartChallenge = async (reason: string) => {
    if (!currentUser || !userState) return;
    const record = {
      date: localClock.date,
      day: userState.currentDay,
      streak: userState.streak,
      reason: sanitizeText(reason || 'Protocol reset', 200)
    };
    const updatedHistory = [...(userState.history || []), record].slice(-50);

    await updateDoc(doc(db, 'users', currentUser.uid), {
      currentDay: 1,
      streak: 0,
      restarts: (userState.restarts || 0) + 1,
      status: 'active',
      startDate: new Date().toISOString(),
      tasks: { ...DEFAULT_TASKS },
      inputs: { ...DEFAULT_INPUTS },
      history: updatedHistory,
      lastUpdated: new Date().toISOString()
    });
    showToast({ message: 'Challenge reset to Day 1.', type: 'error' });
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCurrentScreen('dashboard');
      showToast({ message: 'Signed out.', type: 'success' });
    } catch (err) {
      console.error('Sign out error:', err);
      showToast({ message: 'Failed to sign out.', type: 'error' });
    }
  };

  const handleDeleteAccount = async (password?: string) => {
    const user = auth.currentUser;
    if (!user) return;

    const isPasswordUser = user.providerData.some((p) => p.providerId === 'password');
    // Re-authenticate first so both Firestore delete and Auth delete succeed reliably
    if (isPasswordUser && password && user.email) {
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
    } else if (!isPasswordUser) {
      await reauthenticateWithPopup(user, googleProvider);
    }

    // Delete Firestore document while still authenticated
    try {
      await deleteDoc(doc(db, 'users', user.uid));
    } catch (err: any) {
      // If document never existed (e.g., abandoned onboarding), proceed to Auth deletion
      if (err?.code !== 'not-found') {
        console.warn('Firestore delete before Auth delete warning:', err);
      }
    }

    // Clear app-specific local preferences
    try {
      localStorage.removeItem('75hard_notifications_config');
      sessionStorage.removeItem(`${PENDING_PROFILE_PREFIX}${user.uid}`);
    } catch {
      // ignore
    }

    await deleteUser(user);
    setShowDeleteModal(false);
    setCurrentScreen('dashboard');
    showToast({ message: 'Your account and data have been permanently deleted.', type: 'success' });
  };

  const isPasswordProvider =
    currentUser?.providerData.some((p) => p.providerId === 'password') ?? false;

  const toastNode = toast && (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm surface-card px-4 py-3 shadow-lg flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--ink)]">
        <span
          aria-hidden="true"
          className={`w-2 h-2 rounded-full shrink-0 ${
            toast.type === 'error' ? 'bg-red-500' : 'bg-emerald-500'
          }`}
        />
        <span>{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={() => setToast(null)}
        aria-label="Dismiss notification"
        className="text-xs text-[var(--ink-subtle)] hover:text-[var(--ink)] cursor-pointer"
      >
        ✕
      </button>
    </div>
  );

  const legalNode = legalDoc && (
    <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
  );

  // Loading state
  if (authLoading || (currentUser && emailVerified && stateLoading)) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[var(--line)] border-t-[var(--ink)] rounded-full animate-spin" />
          <p className="text-xs font-medium text-[var(--ink-subtle)]">Loading your account...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated
  if (!currentUser) {
    return (
      <ErrorBoundary onResetSession={handleSignOut}>
        {toastNode}
        {legalNode}
        <AuthScreen
          theme={theme}
          onToggleTheme={toggleTheme}
          onSignupProfileReady={handleSignupProfileReady}
          onOpenLegal={setLegalDoc}
          setToast={showToast}
        />
      </ErrorBoundary>
    );
  }

  // Authenticated but unverified email
  if (!emailVerified) {
    return (
      <ErrorBoundary onResetSession={handleSignOut}>
        {toastNode}
        <EmailVerificationScreen
          user={currentUser}
          onVerified={handleEmailVerified}
          onSignOut={handleSignOut}
          setToast={showToast}
        />
      </ErrorBoundary>
    );
  }

  // Error loading Firestore record
  if (loadError) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center p-4">
        <div className="surface-card max-w-md w-full p-8 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <AlertTriangle size={22} />
          </div>
          <h1 className="text-lg font-bold">Could not load your records</h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">{loadError}</p>
          <div className="flex justify-center gap-2.5 pt-2">
            <button type="button" onClick={() => loadVerifiedUserState(currentUser)} className="btn-primary">
              <RotateCcw size={14} /> Retry
            </button>
            <button type="button" onClick={handleSignOut} className="btn-secondary">
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Verified but missing profile (e.g., fresh Google sign-in)
  if (needsOnboarding) {
    return (
      <ErrorBoundary onResetSession={handleSignOut}>
        {toastNode}
        <OnboardingModal
          userName={currentUser.displayName || ''}
          onSaveProfile={(profile) => createUserDocument(currentUser, profile)}
        />
      </ErrorBoundary>
    );
  }

  if (!userState) return null;

  return (
    <ErrorBoundary onResetSession={handleSignOut}>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
        <Navbar
          currentScreen={currentScreen}
          setCurrentScreen={setCurrentScreen}
          onSignOut={handleSignOut}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        {toastNode}
        {legalNode}

        {showDeleteModal && (
          <DeleteAccountModal
            isPasswordProvider={isPasswordProvider}
            userEmail={currentUser.email || userState.email}
            onConfirmDelete={handleDeleteAccount}
            onClose={() => setShowDeleteModal(false)}
          />
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {currentScreen === 'dashboard' && (
            <div className="space-y-8">
              {/* Quiet workspace header with unboxed tabular metadata */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--line)]">
                <div className="space-y-1">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink)]">
                    Day {userState.currentDay} of 75
                  </h1>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)] font-mono tabular-nums">
                    <span>{userState.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Flame size={13} className="text-amber-500" />
                      Streak {userState.streak}
                    </span>
                    {userState.restarts > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {userState.restarts} {userState.restarts === 1 ? 'restart' : 'restarts'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={13} className="text-[var(--ink-subtle)]" />
                    {localClock.date}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} className="text-[var(--ink-subtle)]" />
                    {localClock.time}
                  </span>
                  <span className="hidden sm:inline text-[var(--ink-subtle)]">
                    ({activeTimezone.replace(/_/g, ' ')})
                  </span>
                </div>
              </div>

              {/* Balanced two-column dashboard */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <section className="lg:col-span-6">
                  <ChecklistProtocol
                    userState={userState}
                    unitSystem={unitSystem}
                    onToggleTask={handleToggleTask}
                    onCompleteDay={handleCompleteDay}
                    completingDay={completingDay}
                  />
                </section>

                <section className="lg:col-span-6">
                  <div className="surface-card p-6 space-y-5">
                    <div>
                      <h2 className="text-base font-bold tracking-tight text-[var(--ink)]">
                        Daily metrics &amp; notes
                      </h2>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                        Auto-saved to your account shortly after you pause typing.
                      </p>
                    </div>
                    <DailyMetrics
                      userState={userState}
                      unitSystem={unitSystem}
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
              unitSystem={unitSystem}
              onLogWeight={handleLogWeight}
            />
          )}

          {currentScreen === 'rules' && (
            <RulesModal
              unitSystem={unitSystem}
              targetWaterLiters={userState.profile?.targetWaterLiters || 4.0}
            />
          )}

          {currentScreen === 'settings' && (
            <SettingsScreen
              userState={userState}
              theme={theme}
              onToggleTheme={toggleTheme}
              onUpdateProfile={handleUpdateProfile}
              onRestartChallenge={handleRestartChallenge}
              onOpenDeleteAccount={() => setShowDeleteModal(true)}
              onOpenLegal={setLegalDoc}
              notificationSettings={notificationSettings}
              setNotificationSettings={setNotificationSettings}
              onSendTestNotification={() =>
                sendNotification('75 Hard reminder', 'Notifications are active in your local timezone.')
              }
              setToast={showToast}
            />
          )}
        </main>

        <footer className="border-t border-[var(--line)] py-5 bg-[var(--surface)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ink-subtle)]">
            <span>© {new Date().getFullYear()} 75 Hard Tracker · Personal discipline journal</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                Terms of Service
              </button>
            </div>
          </div>
        </footer>
      </div>
      <Analytics />
    </ErrorBoundary>
  );
}
