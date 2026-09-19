import React, { useState } from 'react';
import { 
  Bell, 
  Send, 
  RotateCcw, 
  User, 
  LogOut, 
  ShieldCheck, 
  Activity, 
  Save, 
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { UserState, UserProfile } from '../types';

interface SettingsScreenProps {
  userState: UserState;
  onUpdateProfile: (newProfile: UserProfile) => Promise<void>;
  onRestartChallenge: (reason: string) => Promise<void>;
  onSignOut: () => void;
  notificationSettings: {
    enabled: boolean;
    reminderSentDate: string | null;
    warningSentDate: string | null;
  };
  setNotificationSettings: React.Dispatch<React.SetStateAction<any>>;
  onSendTestNotification: () => void;
  setToast: (toast: { message: string; type: 'success' | 'error' } | null) => void;
}

export default function SettingsScreen({
  userState,
  onUpdateProfile,
  onRestartChallenge,
  onSignOut,
  notificationSettings,
  setNotificationSettings,
  onSendTestNotification,
  setToast
}: SettingsScreenProps) {
  const profile = userState.profile || {
    age: 25,
    height: 175,
    weight: 75,
    bodyFat: 18,
    targetWaterLiters: 4.0
  };

  const [age, setAge] = useState(profile.age);
  const [height, setHeight] = useState(profile.height);
  const [weight, setWeight] = useState(profile.weight);
  const [bodyFat, setBodyFat] = useState(profile.bodyFat);
  const [targetWater, setTargetWater] = useState(profile.targetWaterLiters || 4.0);
  const [savingProfile, setSavingProfile] = useState(false);

  // Restart modal/confirm
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);
  const [restartReason, setRestartReason] = useState('Missed evening outdoor workout');
  const [restarting, setRestarting] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated: UserProfile = {
        ...profile,
        age: Number(age),
        height: Number(height),
        weight: Number(weight),
        bodyFat: Number(bodyFat),
        targetWaterLiters: Number(targetWater) || 4.0
      };
      await onUpdateProfile(updated);
      setToast({ message: 'Profile & biometrics updated successfully!', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to update profile.', type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfirmRestart = async () => {
    setRestarting(true);
    try {
      await onRestartChallenge(restartReason);
      setShowRestartConfirm(false);
      setToast({ message: 'Challenge reset to Day 1. Regain your discipline.', type: 'error' });
    } catch (err: any) {
      setToast({ message: err.message || 'Failed to restart.', type: 'error' });
    } finally {
      setRestarting(false);
    }
  };

  const permissionState = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Biometrics & Profile Configuration */}
      <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Activity size={22} />
          </div>
          <div>
            <h3 className="text-base font-black uppercase tracking-tight text-[var(--ink)]">
              Account Biometrics Profile
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Update your age, height, current weight, and estimated body fat percentage.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                Age (Years)
              </label>
              <input
                id="settings-age-input"
                type="number"
                min={12}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                Height (cm)
              </label>
              <input
                id="settings-height-input"
                type="number"
                min={80}
                max={260}
                required
                value={height}
                onChange={(e) => setHeight(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg font-mono font-bold"
              />
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                {(Number(height) / 30.48).toFixed(1)} ft
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                Current Weight (kg)
              </label>
              <input
                id="settings-weight-input"
                type="number"
                step="0.1"
                min={30}
                max={350}
                required
                value={weight}
                onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg font-mono font-bold"
              />
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                {(Number(weight) * 2.20462).toFixed(1)} lbs
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                Est. Body Fat (%)
              </label>
              <input
                id="settings-bodyfat-input"
                type="number"
                step="0.5"
                min={3}
                max={60}
                required
                value={bodyFat}
                onChange={(e) => setBodyFat(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg font-mono font-bold"
              />
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                {bodyFat <= 12 ? 'Athletic' : bodyFat <= 18 ? 'Lean/Fit' : 'Average'}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
              Daily Water Target (Liters)
            </label>
            <div className="flex items-center gap-3">
              <input
                id="settings-water-input"
                type="number"
                step="0.1"
                min={2}
                max={8}
                value={targetWater}
                onChange={(e) => setTargetWater(parseFloat(e.target.value) || 4.0)}
                className="w-28 px-3 py-2 text-sm border border-[var(--line)] rounded-lg font-mono font-bold"
              />
              <span className="text-xs text-[var(--ink-muted)]">
                Standard 75 Hard requirement is 1 gallon (~3.8L - 4.0L)
              </span>
            </div>
          </div>

          <div className="pt-2">
            <button
              id="save-profile-btn"
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 bg-[var(--ink)] text-white text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 shadow-2xs disabled:opacity-50"
            >
              {savingProfile ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <Save size={14} />
                  Save Biometrics Profile
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Notifications Management */}
      <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs">
        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Bell size={22} />
          </div>
          <div>
            <h3 className="text-base font-black uppercase tracking-tight text-[var(--ink)]">
              Daily Discipline Notifications
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Evening reminders and deadline alerts to prevent inadvertent failures.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-200/60">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink)] block">
                Discipline Reminders
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                Sends a reminder warning at 8:45 PM and deadline notice at 9:00 PM.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                id="notifications-toggle"
                type="checkbox"
                checked={notificationSettings.enabled}
                onChange={async (e) => {
                  const checked = e.target.checked;
                  if (checked && typeof Notification !== 'undefined' && Notification.permission === 'default') {
                    try {
                      await Notification.requestPermission();
                    } catch (err) {
                      console.warn('Permission request error:', err);
                    }
                  }
                  setNotificationSettings((s: any) => ({ ...s, enabled: checked }));
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--ink)]"></div>
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200/60">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink)] block">
                Notification Test & Permission
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                Browser Permission: <strong className="uppercase font-mono">{permissionState}</strong> (with automatic in-app fallback).
              </span>
            </div>
            <button
              id="send-test-notification-btn"
              type="button"
              onClick={async () => {
                if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                  try {
                    await Notification.requestPermission();
                  } catch (err) {
                    console.warn('Permission request error:', err);
                  }
                }
                onSendTestNotification();
              }}
              className="px-4 py-2 bg-white border border-[var(--line)] text-xs font-bold uppercase rounded-lg hover:bg-gray-100 transition-colors flex items-center gap-1.5 shrink-0 shadow-2xs"
            >
              <Send size={14} /> Send Test Notification
            </button>
          </div>
        </div>
      </div>

      {/* Honest Restart Section */}
      <div className="bg-white rounded-xl border border-red-200 p-6 shadow-2xs">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <RotateCcw size={22} />
          </div>
          <div>
            <h3 className="text-base font-black uppercase tracking-tight text-red-950">
              Reset Challenge to Day 1
            </h3>
            <p className="text-xs text-red-700/80">
              In accordance with Andy Frisella's 75 Hard code: If you broke any rule, honesty demands resetting to Day 1.
            </p>
          </div>
        </div>

        {!showRestartConfirm ? (
          <button
            id="open-restart-modal-btn"
            type="button"
            onClick={() => setShowRestartConfirm(true)}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors flex items-center gap-2 shadow-2xs"
          >
            <RotateCcw size={14} />
            Declare Failure & Restart to Day 1
          </button>
        ) : (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-red-900">
              <AlertTriangle size={16} />
              Are you certain? Your current Day {userState.currentDay} progress will be archived and reset.
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-red-900 mb-1">
                Reason for Restart
              </label>
              <input
                id="restart-reason-input"
                type="text"
                value={restartReason}
                onChange={(e) => setRestartReason(e.target.value)}
                placeholder="e.g. Missed outdoor workout, cheat meal, forgot picture"
                className="w-full px-3 py-2 text-xs border border-red-300 rounded-lg bg-white"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowRestartConfirm(false)}
                className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-bold bg-white"
              >
                Cancel
              </button>
              <button
                id="confirm-restart-btn"
                type="button"
                disabled={restarting}
                onClick={handleConfirmRestart}
                className="px-4 py-1.5 bg-red-600 text-white text-xs font-bold uppercase rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {restarting ? 'Resetting...' : 'Yes, Reset to Day 1'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Account & Privacy Footer */}
      <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
            <ShieldCheck size={16} className="text-emerald-600" />
            Authenticated as: <span className="font-mono text-gray-600">{userState.email || userState.name}</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-0.5">
            Your data is shielded by Firebase Firestore ABAC Zero-Trust security rules.
          </p>
        </div>

        <button
          id="settings-signout-btn"
          type="button"
          onClick={onSignOut}
          className="px-4 py-2 border border-gray-300 text-xs font-bold text-gray-700 rounded-lg hover:bg-gray-100 flex items-center gap-1.5 shadow-2xs"
        >
          <LogOut size={14} /> Sign Out of Account
        </button>
      </div>
    </div>
  );
}
