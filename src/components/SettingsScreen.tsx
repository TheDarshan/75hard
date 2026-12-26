import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Send,
  RotateCcw,
  Save,
  Download,
  Trash2,
  Sun,
  Moon,
  AlertTriangle,
  FileText,
  Shield
} from 'lucide-react';
import { UnitSystem, UserProfile, UserState } from '../types';
import { LegalDocumentType } from './LegalModal';
import {
  cmToFeetInches,
  detectBrowserTimezone,
  feetInchesToCm,
  flOzToLiters,
  getTimezoneOptions,
  kgToLbs,
  lbsToKg,
  litersToFlOz
} from '../utils/unitsAndTime';

interface SettingsScreenProps {
  userState: UserState;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onUpdateProfile: (newProfile: UserProfile) => Promise<void>;
  onRestartChallenge: (reason: string) => Promise<void>;
  onOpenDeleteAccount: () => void;
  onOpenLegal: (docType: LegalDocumentType) => void;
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
  theme,
  onToggleTheme,
  onUpdateProfile,
  onRestartChallenge,
  onOpenDeleteAccount,
  onOpenLegal,
  notificationSettings,
  setNotificationSettings,
  onSendTestNotification,
  setToast
}: SettingsScreenProps) {
  const profile = userState.profile;
  const activeUnit: UnitSystem = profile.unitSystem || 'metric';

  const [unitSystem, setUnitSystem] = useState<UnitSystem>(activeUnit);
  const [timezone, setTimezone] = useState<string>(profile.timezone || detectBrowserTimezone());
  const timezoneOptions = useMemo(() => getTimezoneOptions(timezone), [timezone]);

  const [age, setAge] = useState<number>(profile.age);
  const [heightCm, setHeightCm] = useState<number>(profile.height);
  const [heightFeet, setHeightFeet] = useState<number>(() => cmToFeetInches(profile.height).feet);
  const [heightInches, setHeightInches] = useState<number>(() => cmToFeetInches(profile.height).inches);
  const [weightInput, setWeightInput] = useState<number>(() =>
    activeUnit === 'imperial' ? kgToLbs(profile.weight) : profile.weight
  );
  const [bodyFat, setBodyFat] = useState<number>(profile.bodyFat);
  const [targetWaterInput, setTargetWaterInput] = useState<number>(() =>
    activeUnit === 'imperial' ? litersToFlOz(profile.targetWaterLiters || 4.0) : profile.targetWaterLiters || 4.0
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Sync form state if profile updates externally (e.g., after weigh-in on Progress screen)
  useEffect(() => {
    const unit: UnitSystem = profile.unitSystem || 'metric';
    setUnitSystem(unit);
    setTimezone(profile.timezone || detectBrowserTimezone());
    setAge(profile.age);
    setHeightCm(profile.height);
    const fi = cmToFeetInches(profile.height);
    setHeightFeet(fi.feet);
    setHeightInches(fi.inches);
    setWeightInput(unit === 'imperial' ? kgToLbs(profile.weight) : profile.weight);
    setBodyFat(profile.bodyFat);
    setTargetWaterInput(
      unit === 'imperial' ? litersToFlOz(profile.targetWaterLiters || 4.0) : profile.targetWaterLiters || 4.0
    );
  }, [
    profile.age,
    profile.height,
    profile.weight,
    profile.bodyFat,
    profile.targetWaterLiters,
    profile.unitSystem,
    profile.timezone
  ]);

  const [showRestartConfirm, setShowRestartConfirm] = useState(false);
  const [restartReason, setRestartReason] = useState('Missed daily workout');
  const [restarting, setRestarting] = useState(false);

  const handleUnitSwitch = (next: UnitSystem) => {
    if (next === unitSystem) return;
    if (next === 'imperial') {
      const fi = cmToFeetInches(heightCm);
      setHeightFeet(fi.feet);
      setHeightInches(fi.inches);
      setWeightInput(kgToLbs(weightInput));
      setTargetWaterInput(litersToFlOz(targetWaterInput));
    } else {
      setHeightCm(Math.round(feetInchesToCm(heightFeet, heightInches) * 10) / 10);
      setWeightInput(lbsToKg(weightInput));
      setTargetWaterInput(flOzToLiters(targetWaterInput));
    }
    setUnitSystem(next);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const canonicalHeight =
      unitSystem === 'imperial' ? feetInchesToCm(heightFeet, heightInches) : Number(heightCm);
    const canonicalWeight = unitSystem === 'imperial' ? lbsToKg(Number(weightInput)) : Number(weightInput);
    const canonicalWater =
      unitSystem === 'imperial' ? flOzToLiters(Number(targetWaterInput)) : Number(targetWaterInput);

    if (age < 13 || age > 120) {
      setToast({ message: 'Age must be between 13 and 120.', type: 'error' });
      return;
    }
    if (canonicalHeight < 80 || canonicalHeight > 260) {
      setToast({ message: 'Please enter a valid height.', type: 'error' });
      return;
    }
    if (canonicalWeight < 25 || canonicalWeight > 350) {
      setToast({ message: 'Please enter a valid weight.', type: 'error' });
      return;
    }
    if (canonicalWater < 1.5 || canonicalWater > 8) {
      setToast({ message: 'Daily water target must be realistic (1.5–8.0 L / 50–270 fl oz).', type: 'error' });
      return;
    }

    setSavingProfile(true);
    try {
      const updated: UserProfile = {
        ...profile,
        age: Math.round(Number(age)),
        height: Math.round(canonicalHeight * 10) / 10,
        weight: Math.round(canonicalWeight * 10) / 10,
        startingWeight: profile.startingWeight ?? profile.weight,
        bodyFat: Number(bodyFat),
        targetWaterLiters: Math.round(canonicalWater * 100) / 100,
        unitSystem,
        timezone
      };
      await onUpdateProfile(updated);
    } catch (err: any) {
      setToast({ message: err?.message || 'Failed to update settings.', type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleExportData = () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        account: {
          name: userState.name,
          email: userState.email
        },
        profile: userState.profile,
        progress: {
          startDate: userState.startDate,
          currentDay: userState.currentDay,
          streak: userState.streak,
          restarts: userState.restarts,
          status: userState.status
        },
        tasks: userState.tasks,
        inputs: userState.inputs,
        weightHistory: userState.weightHistory,
        dailyLogs: userState.dailyLogs,
        restartHistory: userState.history
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `75-hard-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setToast({ message: 'Your data export has been downloaded.', type: 'success' });
    } catch {
      setToast({ message: 'Failed to export data.', type: 'error' });
    }
  };

  const handleConfirmRestart = async () => {
    setRestarting(true);
    try {
      await onRestartChallenge(restartReason.trim() || 'Protocol reset');
      setShowRestartConfirm(false);
    } catch (err: any) {
      setToast({ message: err?.message || 'Failed to reset challenge.', type: 'error' });
    } finally {
      setRestarting(false);
    }
  };

  const permissionState = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Appearance */}
      <div className="surface-card p-6 flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[var(--ink)]">Appearance</h3>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode (saved in this browser).
          </p>
        </div>
        <button id="settings-theme-toggle" type="button" onClick={onToggleTheme} className="btn-secondary">
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          Switch to {theme === 'dark' ? 'Light' : 'Dark'}
        </button>
      </div>

      {/* Units, Timezone & Biometrics */}
      <div className="surface-card p-6 space-y-5">
        <div className="pb-4 border-b border-[var(--line)]">
          <h3 className="text-base font-bold text-[var(--ink)]">Profile, units &amp; timezone</h3>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Stored in metric internally so switching between Metric and Imperial never alters historical accuracy.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--ink)]">Measurement system</label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--surface-muted)]">
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('metric')}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    unitSystem === 'metric'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-2xs'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Metric (kg / cm / L)
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('imperial')}
                  className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    unitSystem === 'imperial'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-2xs'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Imperial (lbs / ft / oz)
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="settings-timezone-select" className="block text-xs font-semibold text-[var(--ink)]">
                Local timezone
              </label>
              <select
                id="settings-timezone-select"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="field-input"
              >
                {timezoneOptions.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label htmlFor="settings-age-input" className="block text-xs font-semibold text-[var(--ink)]">
                Age
              </label>
              <input
                id="settings-age-input"
                type="number"
                min={13}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(parseInt(e.target.value, 10) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>

            {unitSystem === 'metric' ? (
              <div className="space-y-1">
                <label htmlFor="settings-height-input" className="block text-xs font-semibold text-[var(--ink)]">
                  Height (cm)
                </label>
                <input
                  id="settings-height-input"
                  type="number"
                  min={80}
                  max={260}
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(parseFloat(e.target.value) || 0)}
                  className="field-input font-mono tabular-nums"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--ink)]">Height (ft / in)</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={2}
                    max={8}
                    aria-label="Height feet"
                    value={heightFeet}
                    onChange={(e) => setHeightFeet(parseInt(e.target.value, 10) || 0)}
                    className="field-input font-mono tabular-nums px-2"
                  />
                  <input
                    type="number"
                    min={0}
                    max={11}
                    aria-label="Height inches"
                    value={heightInches}
                    onChange={(e) => setHeightInches(parseInt(e.target.value, 10) || 0)}
                    className="field-input font-mono tabular-nums px-2"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="settings-weight-input" className="block text-xs font-semibold text-[var(--ink)]">
                Weight ({unitSystem === 'imperial' ? 'lbs' : 'kg'})
              </label>
              <input
                id="settings-weight-input"
                type="number"
                step="0.1"
                required
                value={weightInput}
                onChange={(e) => setWeightInput(parseFloat(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="settings-bodyfat-input" className="block text-xs font-semibold text-[var(--ink)]">
                Body fat (%)
              </label>
              <input
                id="settings-bodyfat-input"
                type="number"
                step="0.5"
                min={3}
                max={65}
                required
                value={bodyFat}
                onChange={(e) => setBodyFat(parseFloat(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
            <div className="space-y-1 w-full sm:w-48">
              <label htmlFor="settings-water-input" className="block text-xs font-semibold text-[var(--ink)]">
                Daily water target ({unitSystem === 'imperial' ? 'fl oz' : 'L'})
              </label>
              <input
                id="settings-water-input"
                type="number"
                step={unitSystem === 'imperial' ? '1' : '0.1'}
                required
                value={targetWaterInput}
                onChange={(e) => setTargetWaterInput(parseFloat(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>

            <button id="settings-save-profile-btn" type="submit" disabled={savingProfile} className="btn-primary py-2.5">
              <Save size={14} />
              {savingProfile ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Reminders */}
      <div className="surface-card p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bell size={18} className="text-[var(--ink-muted)] mt-0.5 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">Evening reminders</h3>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Alerts at 8:45 PM and 9:00 PM in your selected timezone ({timezone.replace(/_/g, ' ')}) when tasks remain.
              </p>
              <p className="text-[11px] text-[var(--ink-subtle)] mt-1">
                Browser permission: <span className="font-mono">{permissionState}</span>
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              id="notifications-toggle"
              type="checkbox"
              checked={notificationSettings.enabled}
              onChange={async (e) => {
                const checked = e.target.checked;
                if (checked && typeof Notification !== 'undefined' && Notification.permission === 'default') {
                  try {
                    await Notification.requestPermission();
                  } catch {
                    // ignore blocked prompt
                  }
                }
                setNotificationSettings((s: any) => ({ ...s, enabled: checked }));
              }}
              className="sr-only peer"
            />
            <div className="w-10 h-6 bg-[var(--surface-muted)] border border-[var(--line)] rounded-full peer peer-checked:bg-[var(--ink)] after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white dark:after:bg-slate-200 peer-checked:after:bg-[var(--surface)] after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
          </label>
        </div>

        <div className="pt-2 border-t border-[var(--line)] flex justify-end">
          <button
            id="send-test-notification-btn"
            type="button"
            onClick={async () => {
              if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                try {
                  await Notification.requestPermission();
                } catch {
                  // ignore
                }
              }
              onSendTestNotification();
            }}
            className="btn-secondary"
          >
            <Send size={13} />
            Send test reminder
          </button>
        </div>
      </div>

      {/* Privacy & Data Ownership */}
      <div className="surface-card p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-[var(--ink)]">Privacy &amp; data</h3>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Download a portable copy of your records or review our policies.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button id="export-data-btn" type="button" onClick={handleExportData} className="btn-secondary">
            <Download size={14} />
            Export JSON data
          </button>
          <button type="button" onClick={() => onOpenLegal('privacy')} className="btn-secondary">
            <Shield size={14} />
            Privacy Policy
          </button>
          <button type="button" onClick={() => onOpenLegal('terms')} className="btn-secondary">
            <FileText size={14} />
            Terms of Service
          </button>
        </div>
      </div>

      {/* Honest restart & delete account */}
      <div className="surface-card p-6 border-red-200 dark:border-red-900/60 space-y-5">
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <AlertTriangle size={18} />
          <h3 className="text-sm font-bold">Account actions</h3>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[var(--line)]">
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">Restart at Day 1</p>
            <p className="text-xs text-[var(--ink-muted)]">
              Missed a rule? Reset your day counter and streak honestly while keeping your restart log.
            </p>
          </div>
          <button
            id="restart-challenge-btn"
            type="button"
            onClick={() => setShowRestartConfirm(true)}
            className="btn-secondary text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/70 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <RotateCcw size={14} />
            Restart Day 1
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[var(--ink)]">Delete account permanently</p>
            <p className="text-xs text-[var(--ink-muted)]">
              Erases your Firestore document and Firebase Authentication account. Cannot be undone.
            </p>
          </div>
          <button
            id="open-delete-account-btn"
            type="button"
            onClick={onOpenDeleteAccount}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 size={14} />
            Delete account
          </button>
        </div>
      </div>

      {/* Restart confirmation modal */}
      {showRestartConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !restarting && setShowRestartConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm challenge restart"
        >
          <div className="surface-card max-w-md w-full p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-base font-bold text-[var(--ink)]">Reset challenge to Day 1?</h3>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Your current Day {userState.currentDay} streak ({userState.streak}) will reset to 0 and this restart will be
              recorded in your history.
            </p>
            <div className="space-y-1">
              <label htmlFor="restart-reason-input" className="block text-xs font-semibold text-[var(--ink)]">
                Reason (optional)
              </label>
              <input
                id="restart-reason-input"
                type="text"
                maxLength={200}
                value={restartReason}
                onChange={(e) => setRestartReason(e.target.value)}
                className="field-input"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" disabled={restarting} onClick={() => setShowRestartConfirm(false)} className="btn-secondary">
                Cancel
              </button>
              <button
                id="confirm-restart-btn"
                type="button"
                disabled={restarting}
                onClick={handleConfirmRestart}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {restarting ? 'Resetting...' : 'Confirm reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
