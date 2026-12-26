import React, { useState } from 'react';
import { Check, Flame, Plus, AlertTriangle } from 'lucide-react';
import { UnitSystem, UserState } from '../types';
import {
  formatHeight,
  formatWeight,
  formatWeightDelta,
  lbsToKg
} from '../utils/unitsAndTime';

interface ProgressVisualizerProps {
  userState: UserState;
  unitSystem: UnitSystem;
  onLogWeight: (weightKg: number) => Promise<void>;
}

export default function ProgressVisualizer({
  userState,
  unitSystem,
  onLogWeight
}: ProgressVisualizerProps) {
  const [newWeight, setNewWeight] = useState<string>('');
  const [loggingWeight, setLoggingWeight] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const profile = userState.profile;
  const weightHistory = userState.weightHistory || [];
  const isImperial = unitSystem === 'imperial';

  // Preserve immutable starting baseline instead of reading overwritten profile.weight
  const startingWeightKg =
    profile.startingWeight ??
    (weightHistory.length > 0 ? weightHistory[0].weight : profile.weight);
  const latestWeightKg =
    weightHistory.length > 0
      ? weightHistory[weightHistory.length - 1].weight
      : profile.weight;
  const weightDeltaKg = Math.round((latestWeightKg - startingWeightKg) * 10) / 10;

  const handleAddWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = parseFloat(newWeight);
    const weightKg = isImperial ? lbsToKg(raw) : raw;

    if (!Number.isFinite(raw) || weightKg < 25 || weightKg > 350) {
      setError(
        isImperial
          ? 'Please enter a valid weight between 55 and 770 lbs.'
          : 'Please enter a valid weight between 25 and 350 kg.'
      );
      return;
    }

    setError(null);
    setLoggingWeight(true);
    try {
      await onLogWeight(Math.round(weightKg * 10) / 10);
      setNewWeight('');
    } catch (err: any) {
      setError(err?.message || 'Failed to log weight.');
    } finally {
      setLoggingWeight(false);
    }
  };

  const days = Array.from({ length: 75 }, (_, i) => i + 1);

  return (
    <div className="space-y-8">
      {/* Biometrics summary & quick weigh-in */}
      <div className="surface-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--ink)]">
              Biometrics &amp; progress
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Changes compare against your Day 1 baseline weight.
            </p>
          </div>

          <form onSubmit={handleAddWeight} className="flex items-center gap-2">
            <input
              id="log-weight-input"
              type="number"
              step="0.1"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder={isImperial ? '164.5' : '74.5'}
              aria-label={`New weight in ${isImperial ? 'lbs' : 'kg'}`}
              className="field-input w-28 font-mono tabular-nums"
            />
            <span className="text-xs font-mono text-[var(--ink-muted)]">
              {isImperial ? 'lbs' : 'kg'}
            </span>
            <button
              id="submit-weight-btn"
              type="submit"
              disabled={loggingWeight || !newWeight}
              className="btn-primary py-2"
            >
              <Plus size={14} />
              Log weight
            </button>
          </form>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-[var(--ink-subtle)]">Age / Height</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[var(--ink)] mt-1">
              {profile.age} <span className="text-xs font-normal text-[var(--ink-muted)]">yrs</span>
            </p>
            <p className="text-xs font-mono text-[var(--ink-muted)] mt-0.5">
              {formatHeight(profile.height, unitSystem)}
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--ink-subtle)]">Starting weight</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[var(--ink)] mt-1">
              {formatWeight(startingWeightKg, unitSystem)}
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">Day 1 baseline</p>
          </div>

          <div>
            <p className="text-xs text-[var(--ink-subtle)]">Current weight</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[var(--ink)] mt-1">
              {formatWeight(latestWeightKg, unitSystem)}
            </p>
            <p
              className={`text-xs font-mono tabular-nums font-semibold mt-0.5 ${
                weightDeltaKg < 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : weightDeltaKg > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-[var(--ink-subtle)]'
              }`}
            >
              {weightDeltaKg === 0 ? 'No change yet' : `${formatWeightDelta(weightDeltaKg, unitSystem)} vs Day 1`}
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--ink-subtle)]">Estimated body fat</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[var(--accent)] mt-1">
              {profile.bodyFat}%
            </p>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              {weightHistory.length} {weightHistory.length === 1 ? 'weigh-in' : 'weigh-ins'} logged
            </p>
          </div>
        </div>
      </div>

      {/* 75-Day Matrix */}
      <div className="surface-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--ink)]">75-day grid</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Days 25, 50, and 75 are marked as milestone checkpoints.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-emerald-600 dark:bg-emerald-500" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-amber-400" />
              Active (Day {userState.currentDay})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[var(--surface-muted)] border border-[var(--line)]" />
              Upcoming
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 lg:grid-cols-[repeat(15,minmax(0,1fr))] gap-2">
          {days.map((dayNum) => {
            const isCompleted = dayNum < userState.currentDay || (userState.status === 'completed' && dayNum <= 75);
            const isCurrent = dayNum === userState.currentDay && userState.status !== 'completed';
            const isMilestone = [25, 50, 75].includes(dayNum);

            return (
              <div
                key={dayNum}
                className={`h-12 rounded-lg flex flex-col items-center justify-center font-mono tabular-nums relative transition-colors ${
                  isCompleted
                    ? 'bg-emerald-600 dark:bg-emerald-500/90 text-white'
                    : isCurrent
                    ? 'bg-amber-400 text-amber-950 font-bold ring-2 ring-amber-500/60'
                    : 'bg-[var(--surface-muted)]/60 border border-[var(--line)] text-[var(--ink-subtle)]'
                }`}
                title={isMilestone ? `Day ${dayNum} Milestone` : `Day ${dayNum}`}
              >
                <span className="text-[11px] font-semibold leading-none">
                  {dayNum}
                  {isMilestone ? '★' : ''}
                </span>
                {isCompleted ? (
                  <Check size={12} className="mt-1" strokeWidth={2.5} />
                ) : isCurrent ? (
                  <Flame size={12} className="mt-1" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Weight history table */}
      {weightHistory.length > 0 && (
        <div className="surface-card p-6 space-y-4">
          <h3 className="text-sm font-bold text-[var(--ink)]">Weigh-in history</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-[var(--line)] text-[var(--ink-subtle)]">
                <tr>
                  <th className="py-2.5 pr-4 font-semibold">Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Day</th>
                  <th className="py-2.5 pr-4 font-semibold text-right">
                    Weight ({isImperial ? 'lbs' : 'kg'})
                  </th>
                  <th className="py-2.5 font-semibold text-right">Change from Day 1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] font-mono tabular-nums">
                {weightHistory
                  .slice()
                  .reverse()
                  .map((entry, idx) => {
                    const deltaKg = Math.round((entry.weight - startingWeightKg) * 10) / 10;
                    return (
                      <tr key={`${entry.date}-${entry.day}-${idx}`}>
                        <td className="py-2.5 pr-4 text-[var(--ink-muted)]">{entry.date}</td>
                        <td className="py-2.5 pr-4 font-semibold text-[var(--ink)]">Day {entry.day}</td>
                        <td className="py-2.5 pr-4 text-right font-semibold text-[var(--ink)]">
                          {formatWeight(entry.weight, unitSystem)}
                        </td>
                        <td
                          className={`py-2.5 text-right font-semibold ${
                            deltaKg < 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : deltaKg > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-[var(--ink-subtle)]'
                          }`}
                        >
                          {deltaKg === 0 ? 'Baseline' : formatWeightDelta(deltaKg, unitSystem)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Restart log */}
      {userState.history && userState.history.length > 0 && (
        <div className="surface-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
            <AlertTriangle size={17} />
            <h3 className="text-sm font-bold">Restart history</h3>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {userState.history.map((h, i) => (
              <div key={`${h.date}-${i}`} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-[var(--ink)]">{h.date}</span>
                  <span className="text-[var(--ink-muted)]"> · Reset on Day {h.day} (streak {h.streak})</span>
                </div>
                <span className="text-red-700 dark:text-red-300 font-medium">
                  {h.reason || 'Protocol reset'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
