import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Flame, 
  Calendar, 
  Activity, 
  TrendingDown, 
  Plus, 
  Scale, 
  Award,
  History as HistoryIcon,
  ShieldAlert
} from 'lucide-react';
import { UserState, WeightEntry } from '../types';

interface ProgressVisualizerProps {
  userState: UserState;
  onLogWeight: (weight: number) => Promise<void>;
}

export default function ProgressVisualizer({ userState, onLogWeight }: ProgressVisualizerProps) {
  const [newWeight, setNewWeight] = useState<string>('');
  const [loggingWeight, setLoggingWeight] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const profile = userState.profile || {
    age: 25,
    height: 175,
    weight: 75,
    bodyFat: 18,
    targetWaterLiters: 4.0
  };

  const startingWeight = profile.weight || 0;
  const weightHistory = userState.weightHistory || [];
  const latestWeight = weightHistory.length > 0 
    ? weightHistory[weightHistory.length - 1].weight 
    : startingWeight;
  const weightDelta = Math.round((latestWeight - startingWeight) * 10) / 10;

  const handleAddWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(newWeight);
    if (isNaN(w) || w < 20 || w > 400) {
      setError('Please enter a valid weight (20 - 400 kg).');
      return;
    }
    setError(null);
    setLoggingWeight(true);
    try {
      await onLogWeight(w);
      setNewWeight('');
    } catch (err: any) {
      setError(err.message || 'Failed to log weight');
    } finally {
      setLoggingWeight(false);
    }
  };

  // 75 Days Grid Generator
  const days = Array.from({ length: 75 }, (_, i) => i + 1);

  return (
    <div className="space-y-8">
      {/* Biometrics & Body Transformation Header */}
      <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--ink)] text-white flex items-center justify-center">
                <Activity size={18} />
              </div>
              <h2 className="text-lg font-black uppercase tracking-tight text-[var(--ink)]">
                Biometrics & Body Composition
              </h2>
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Personal baseline established at account creation. Stored privately.
            </p>
          </div>

          {/* Quick Weight Check-In Form */}
          <form onSubmit={handleAddWeight} className="flex items-center gap-2">
            <input
              id="log-weight-input"
              type="number"
              step="0.1"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder="e.g. 74.5"
              className="w-28 px-3 py-2 text-xs border border-[var(--line)] rounded-lg font-mono font-bold bg-white"
            />
            <span className="text-xs font-bold text-gray-500">kg</span>
            <button
              id="submit-weight-btn"
              type="submit"
              disabled={loggingWeight || !newWeight}
              className="px-3 py-2 bg-[var(--ink)] text-white text-xs font-bold uppercase rounded-lg hover:bg-gray-800 disabled:opacity-40 flex items-center gap-1 shadow-2xs"
            >
              <Plus size={14} /> Log Weight
            </button>
          </form>
        </div>

        {error && (
          <div className="mt-3 p-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/60">
            <span className="text-[10px] font-mono uppercase tracking-widest text-gray-500 block mb-1">
              Age / Height
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold text-[var(--ink)]">{profile.age} yrs</span>
              <span className="text-xs text-gray-400 font-mono">/ {profile.height} cm</span>
            </div>
            <span className="text-[11px] text-gray-400 font-mono">
              {(profile.height / 30.48).toFixed(1)} ft
            </span>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/60">
            <span className="text-[10px] font-mono uppercase tracking-widest text-gray-500 block mb-1">
              Starting Weight
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-extrabold text-[var(--ink)]">{startingWeight}</span>
              <span className="text-xs font-bold text-gray-500">kg</span>
            </div>
            <span className="text-[11px] text-gray-400 font-mono">
              {(startingWeight * 2.20462).toFixed(1)} lbs
            </span>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/60">
            <span className="text-[10px] font-mono uppercase tracking-widest text-gray-500 block mb-1">
              Current Weight
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-[var(--ink)]">{latestWeight} kg</span>
              {weightDelta !== 0 && (
                <span className={`text-xs font-bold ${weightDelta < 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
                </span>
              )}
            </div>
            <span className="text-[11px] text-gray-400 font-mono">
              {weightHistory.length} check-ins logged
            </span>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/60">
            <span className="text-[10px] font-mono uppercase tracking-widest text-gray-500 block mb-1">
              Est. Body Fat
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-extrabold text-[var(--accent)]">{profile.bodyFat}%</span>
            </div>
            <span className="text-[11px] text-gray-400 font-mono">
              {profile.bodyFat <= 12 ? 'Athletic' : profile.bodyFat <= 18 ? 'Lean / Fit' : 'Average'}
            </span>
          </div>
        </div>
      </div>

      {/* The 75-Day Challenge Matrix Grid */}
      <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Calendar size={20} className="text-amber-500" />
              <h2 className="text-lg font-black uppercase tracking-tight text-[var(--ink)]">
                75-Day Discipline Grid
              </h2>
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Every day is a binary win or loss. Days 25, 50, and 75 are major milestone checkpoints.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono font-bold">
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded bg-emerald-600"></div>
              <span>Completed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded bg-amber-400 animate-pulse"></div>
              <span>Active Day {userState.currentDay}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded bg-gray-100 border border-gray-200"></div>
              <span>Upcoming</span>
            </div>
          </div>
        </div>

        {/* 75 Days Grid Cells */}
        <div className="grid grid-cols-5 sm:grid-cols-10 md:grid-cols-15 gap-2">
          {days.map((dayNum) => {
            const isCompleted = dayNum < userState.currentDay;
            const isCurrent = dayNum === userState.currentDay;
            const isMilestone = [25, 50, 75].includes(dayNum);

            return (
              <div
                key={dayNum}
                className={`h-12 rounded-lg flex flex-col items-center justify-center p-1 font-mono transition-all relative ${
                  isCompleted
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : isCurrent
                    ? 'bg-amber-400 text-amber-950 ring-2 ring-amber-500 font-extrabold shadow-sm'
                    : 'bg-gray-50 border border-gray-200/80 text-gray-400'
                }`}
              >
                {isMilestone && (
                  <span className={`absolute -top-1.5 -right-1.5 text-[8px] font-bold px-1 rounded-full ${
                    isCompleted ? 'bg-amber-300 text-amber-950' : 'bg-gray-700 text-white'
                  }`}>
                    ★
                  </span>
                )}
                <span className="text-[10px] font-bold tracking-tight leading-none">
                  D{dayNum}
                </span>
                {isCompleted ? (
                  <CheckCircle2 size={12} className="mt-1" />
                ) : isCurrent ? (
                  <Flame size={12} className="mt-1 text-amber-900" />
                ) : (
                  <span className="text-[9px] text-gray-300 mt-1">-</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Weight History Log Table */}
      {weightHistory.length > 0 && (
        <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs">
          <div className="flex items-center gap-2 mb-4">
            <Scale size={18} className="text-gray-600" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--ink)]">
              Weight Check-in History
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] font-mono uppercase bg-gray-50 border-b border-gray-200 text-gray-500">
                <tr>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Challenge Day</th>
                  <th className="py-2.5 px-3">Weight (kg)</th>
                  <th className="py-2.5 px-3">Weight (lbs)</th>
                  <th className="py-2.5 px-3">Delta from Start</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-mono">
                {weightHistory.slice().reverse().map((entry, idx) => {
                  const delta = Math.round((entry.weight - startingWeight) * 10) / 10;
                  return (
                    <tr key={idx} className="hover:bg-gray-50/50">
                      <td className="py-2.5 px-3 font-medium text-gray-600">{entry.date}</td>
                      <td className="py-2.5 px-3 font-bold text-[var(--ink)]">Day {entry.day}</td>
                      <td className="py-2.5 px-3 font-bold text-[var(--ink)]">{entry.weight} kg</td>
                      <td className="py-2.5 px-3 text-gray-500">{(entry.weight * 2.20462).toFixed(1)} lbs</td>
                      <td className="py-2.5 px-3">
                        <span className={`font-bold ${delta < 0 ? 'text-emerald-600' : delta > 0 ? 'text-rose-600' : 'text-gray-400'}`}>
                          {delta > 0 ? `+${delta}` : delta} kg
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Failure & Restart Records (if any) */}
      {userState.history && userState.history.length > 0 && (
        <div className="bg-white rounded-xl border border-red-200 p-6 shadow-2xs">
          <div className="flex items-center gap-2 mb-3 text-red-600">
            <ShieldAlert size={18} />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              Discipline Restarts & Failure Records
            </h3>
          </div>
          <p className="text-xs text-gray-500 mb-4">
            The rules of 75 Hard demand zero compromise. Failing even one task requires resetting back to Day 1.
          </p>
          <div className="space-y-2">
            {userState.history.map((h, i) => (
              <div key={i} className="p-3 bg-red-50/50 border border-red-100 rounded-lg text-xs flex justify-between items-center">
                <div>
                  <span className="font-bold text-red-900">Restart on {h.date}</span>
                  <span className="text-red-700 ml-2">at Day {h.day} (Streak: {h.streak})</span>
                </div>
                <span className="font-mono text-[11px] bg-red-100 text-red-800 px-2 py-0.5 rounded font-bold">
                  {h.reason || 'Unfinished Protocol'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
