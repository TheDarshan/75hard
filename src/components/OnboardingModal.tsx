import React, { useState, useMemo } from 'react';
import { UnitSystem, UserProfile } from '../types';
import { CheckCircle2, Globe, Shield } from 'lucide-react';
import {
  detectBrowserTimezone,
  detectDefaultUnitSystem,
  feetInchesToCm,
  flOzToLiters,
  getTimezoneOptions,
  lbsToKg
} from '../utils/unitsAndTime';

interface OnboardingModalProps {
  userName: string;
  onSaveProfile: (profile: UserProfile) => Promise<void>;
}

export default function OnboardingModal({ userName, onSaveProfile }: OnboardingModalProps) {
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(detectDefaultUnitSystem);
  const [timezone, setTimezone] = useState<string>(detectBrowserTimezone);
  const timezoneOptions = useMemo(() => getTimezoneOptions(timezone), [timezone]);

  const [age, setAge] = useState<number | ''>(25);
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [heightCm, setHeightCm] = useState<number | ''>(175);
  const [heightFeet, setHeightFeet] = useState<number | ''>(5);
  const [heightInches, setHeightInches] = useState<number | ''>(9);
  const [weightInput, setWeightInput] = useState<number | ''>(() =>
    detectDefaultUnitSystem() === 'imperial' ? 165 : 75
  );
  const [bodyFat, setBodyFat] = useState<number>(18);
  const [targetWaterInput, setTargetWaterInput] = useState<number>(() =>
    detectDefaultUnitSystem() === 'imperial' ? 128 : 4.0
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnitSwitch = (next: UnitSystem) => {
    if (next === unitSystem) return;
    if (next === 'imperial') {
      if (heightCm !== '') {
        const totalIn = Number(heightCm) / 2.54;
        const ft = Math.floor(totalIn / 12);
        const inc = Math.round(totalIn - ft * 12);
        setHeightFeet(inc === 12 ? ft + 1 : ft);
        setHeightInches(inc === 12 ? 0 : inc);
      }
      if (weightInput !== '') {
        setWeightInput(Math.round((Number(weightInput) / 0.45359237) * 10) / 10);
      }
      setTargetWaterInput(128);
    } else {
      if (heightFeet !== '' || heightInches !== '') {
        setHeightCm(Math.round(feetInchesToCm(Number(heightFeet) || 0, Number(heightInches) || 0)));
      }
      if (weightInput !== '') {
        setWeightInput(Math.round(lbsToKg(Number(weightInput)) * 10) / 10);
      }
      setTargetWaterInput(4.0);
    }
    setUnitSystem(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const canonicalHeight =
      unitSystem === 'imperial'
        ? feetInchesToCm(Number(heightFeet) || 0, Number(heightInches) || 0)
        : Number(heightCm);
    const canonicalWeight =
      unitSystem === 'imperial' ? lbsToKg(Number(weightInput) || 0) : Number(weightInput);
    const canonicalWater =
      unitSystem === 'imperial' ? flOzToLiters(Number(targetWaterInput) || 128) : Number(targetWaterInput);

    if (!age || Number(age) < 13 || Number(age) > 120) {
      setError('Please enter a valid age between 13 and 120.');
      return;
    }
    if (!canonicalHeight || canonicalHeight < 80 || canonicalHeight > 260) {
      setError(unitSystem === 'imperial' ? 'Please enter a valid height.' : 'Please enter a valid height (80–260 cm).');
      return;
    }
    if (!canonicalWeight || canonicalWeight < 25 || canonicalWeight > 350) {
      setError(unitSystem === 'imperial' ? 'Please enter a valid weight.' : 'Please enter a valid weight (25–350 kg).');
      return;
    }
    if (!canonicalWater || canonicalWater < 1.5 || canonicalWater > 8) {
      setError('Please enter a realistic daily water target.');
      return;
    }

    setSubmitting(true);
    try {
      await onSaveProfile({
        age: Math.round(Number(age)),
        height: Math.round(canonicalHeight * 10) / 10,
        weight: Math.round(canonicalWeight * 10) / 10,
        startingWeight: Math.round(canonicalWeight * 10) / 10,
        bodyFat: Number(bodyFat),
        gender,
        targetWaterLiters: Math.round(canonicalWater * 100) / 100,
        unitSystem,
        timezone,
        createdAt: new Date().toISOString()
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to save baseline profile.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center p-4">
      <div className="surface-card max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-xl">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight text-[var(--ink)]">
            Welcome, {userName || 'Athlete'}
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Set your baseline metrics, preferred units, and local timezone to begin Day 1.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Units toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--surface-muted)]">
            <button
              type="button"
              onClick={() => handleUnitSwitch('metric')}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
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
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                unitSystem === 'imperial'
                  ? 'bg-[var(--surface)] text-[var(--ink)] shadow-2xs'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              Imperial (lbs / ft / oz)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="onboard-age-input" className="block text-xs font-semibold text-[var(--ink)]">
                Age
              </label>
              <input
                id="onboard-age-input"
                type="number"
                min={13}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="onboard-gender-select" className="block text-xs font-semibold text-[var(--ink)]">
                Sex / Gender
              </label>
              <select
                id="onboard-gender-select"
                value={gender}
                onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                className="field-input"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Prefer not to say</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {unitSystem === 'metric' ? (
              <div className="space-y-1">
                <label htmlFor="onboard-height-input" className="block text-xs font-semibold text-[var(--ink)]">
                  Height (cm)
                </label>
                <input
                  id="onboard-height-input"
                  type="number"
                  min={80}
                  max={260}
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  className="field-input font-mono tabular-nums"
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--ink)]">Height (ft / in)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={2}
                    max={8}
                    aria-label="Height feet"
                    required
                    value={heightFeet}
                    onChange={(e) => setHeightFeet(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                    className="field-input font-mono tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    max={11}
                    aria-label="Height inches"
                    required
                    value={heightInches}
                    onChange={(e) => setHeightInches(e.target.value === '' ? '' : parseInt(e.target.value, 10))}
                    className="field-input font-mono tabular-nums"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="onboard-weight-input" className="block text-xs font-semibold text-[var(--ink)]">
                Starting weight ({unitSystem === 'imperial' ? 'lbs' : 'kg'})
              </label>
              <input
                id="onboard-weight-input"
                type="number"
                step="0.1"
                required
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value === '' ? '' : parseFloat(e.target.value))}
                className="field-input font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <label htmlFor="onboard-bodyfat-slider" className="font-semibold text-[var(--ink)]">
                Estimated body fat
              </label>
              <span className="font-mono tabular-nums font-bold text-[var(--accent)]">{bodyFat}%</span>
            </div>
            <input
              id="onboard-bodyfat-slider"
              type="range"
              min={5}
              max={50}
              step={0.5}
              value={bodyFat}
              onChange={(e) => setBodyFat(parseFloat(e.target.value))}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[var(--ink-subtle)] font-mono">
              <span>8–12% Athletic</span>
              <span>13–19% Fit</span>
              <span>20–25% Average</span>
              <span>26%+</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="onboard-water-input" className="block text-xs font-semibold text-[var(--ink)]">
                Water target ({unitSystem === 'imperial' ? 'fl oz' : 'L'})
              </label>
              <input
                id="onboard-water-input"
                type="number"
                step={unitSystem === 'imperial' ? '1' : '0.1'}
                required
                value={targetWaterInput}
                onChange={(e) => setTargetWaterInput(parseFloat(e.target.value) || 0)}
                className="field-input font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="onboard-timezone-select" className="flex items-center gap-1 text-xs font-semibold text-[var(--ink)]">
                <Globe size={12} className="text-[var(--ink-subtle)]" />
                Timezone
              </label>
              <select
                id="onboard-timezone-select"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="field-input text-xs"
              >
                {timezoneOptions.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button id="onboard-submit-btn" type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <CheckCircle2 size={16} />
            {submitting ? 'Saving baseline...' : 'Save Metrics & Start Day 1'}
          </button>
        </form>

        <p className="text-xs text-[var(--ink-subtle)] text-center flex items-center justify-center gap-1.5">
          <Shield size={13} className="text-[var(--success)]" />
          Stored strictly under your verified account.
        </p>
      </div>
    </div>
  );
}
