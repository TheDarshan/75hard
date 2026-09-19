import React, { useState } from 'react';
import { UserProfile } from '../types';
import { Activity, CheckCircle2, Shield } from 'lucide-react';

interface OnboardingModalProps {
  userName: string;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
}

export default function OnboardingModal({ userName, onSaveProfile }: OnboardingModalProps) {
  const [age, setAge] = useState<number | ''>(25);
  const [height, setHeight] = useState<number | ''>(175);
  const [weight, setWeight] = useState<number | ''>(75);
  const [bodyFat, setBodyFat] = useState<number>(18);
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [targetWater, setTargetWater] = useState<number>(4.0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!age || Number(age) < 12 || Number(age) > 120) {
      setError('Please provide a valid age between 12 and 120.');
      return;
    }
    if (!height || Number(height) < 80 || Number(height) > 260) {
      setError('Please provide a valid height in cm (e.g. 175).');
      return;
    }
    if (!weight || Number(weight) < 30 || Number(weight) > 350) {
      setError('Please provide your current weight in kg (e.g. 75).');
      return;
    }
    if (bodyFat < 3 || bodyFat > 65) {
      setError('Please provide an estimated body fat % between 3% and 65%.');
      return;
    }

    setSubmitting(true);
    try {
      await onSaveProfile({
        age: Number(age),
        height: Number(height),
        weight: Number(weight),
        bodyFat: Number(bodyFat),
        gender,
        targetWaterLiters: targetWater || 4.0,
        createdAt: new Date().toISOString()
      });
    } catch (err: any) {
      console.error('Error saving onboarding profile:', err);
      setError(err.message || 'Failed to save profile metrics.');
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[var(--line)] my-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Activity size={22} />
          </div>
          <div>
            <h2 className="text-xl font-black uppercase tracking-tight text-[var(--ink)]">
              Welcome, {userName || 'Athlete'}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Set your physical baseline to initialize your 75 Hard journey
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                Age (Years)
              </label>
              <input
                id="onboard-age-input"
                type="number"
                min={12}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(e.target.value === '' ? '' : parseInt(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white focus:ring-1 focus:ring-[var(--ink)]"
                placeholder="25"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                Gender
              </label>
              <select
                id="onboard-gender-select"
                value={gender}
                onChange={(e) => setGender(e.target.value as any)}
                className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white focus:ring-1 focus:ring-[var(--ink)]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Prefer not to say</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                Height (cm)
              </label>
              <input
                id="onboard-height-input"
                type="number"
                min={80}
                max={260}
                required
                value={height}
                onChange={(e) => setHeight(e.target.value === '' ? '' : parseFloat(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white focus:ring-1 focus:ring-[var(--ink)]"
                placeholder="175"
              />
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                {height ? `${(Number(height) / 30.48).toFixed(1)} ft` : ''}
              </span>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                Current Weight (kg)
              </label>
              <input
                id="onboard-weight-input"
                type="number"
                step="0.1"
                min={30}
                max={350}
                required
                value={weight}
                onChange={(e) => setWeight(e.target.value === '' ? '' : parseFloat(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white focus:ring-1 focus:ring-[var(--ink)]"
                placeholder="75.0"
              />
              <span className="text-[10px] text-gray-400 mt-0.5 block">
                {weight ? `${(Number(weight) * 2.20462).toFixed(1)} lbs` : ''}
              </span>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink)]">
                Body Fat % (Estimate)
              </label>
              <span className="text-xs font-mono font-bold text-[var(--accent)]">
                {bodyFat}%
              </span>
            </div>
            <input
              id="onboard-bodyfat-slider"
              type="range"
              min="5"
              max="50"
              step="0.5"
              value={bodyFat}
              onChange={(e) => setBodyFat(parseFloat(e.target.value))}
              className="w-full accent-[var(--ink)] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[var(--ink-muted)] mt-1 font-mono">
              <span>8-12% (Athletic)</span>
              <span>13-19% (Lean/Fit)</span>
              <span>20-25% (Average)</span>
              <span>26%+</span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
              Daily Water Target (Liters)
            </label>
            <div className="flex items-center gap-3">
              <input
                id="onboard-water-input"
                type="number"
                step="0.1"
                min={2}
                max={8}
                value={targetWater}
                onChange={(e) => setTargetWater(parseFloat(e.target.value) || 4.0)}
                className="w-28 px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white font-mono font-bold"
              />
              <span className="text-xs text-[var(--ink-muted)]">
                1 Gallon is ~3.8L to 4.0L
              </span>
            </div>
          </div>

          <div className="pt-3">
            <button
              id="onboard-submit-btn"
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[var(--ink)] text-white text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-gray-800 transition-colors shadow-sm disabled:opacity-50"
            >
              {submitting ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  Lock In Metrics & Enter 75 Hard
                </>
              )}
            </button>
          </div>
        </form>

        <p className="text-[11px] text-[var(--ink-muted)] text-center mt-4 flex items-center justify-center gap-1">
          <Shield size={12} className="text-emerald-600" />
          Strictly private. Stored only in your secure account.
        </p>
      </div>
    </div>
  );
}
