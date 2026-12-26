import React, { useState, useEffect, useRef } from 'react';
import { Droplets, Plus } from 'lucide-react';
import { UnitSystem, UserInputs, UserState } from '../types';
import { flOzToLiters, formatWater, litersToFlOz } from '../utils/unitsAndTime';

interface DailyMetricsProps {
  userState: UserState;
  unitSystem: UnitSystem;
  onUpdateInput: (key: string, value: any) => Promise<void>;
}

function DebouncedInputBlock({
  label,
  val,
  onChange,
  type = 'text',
  placeholder,
  suffix
}: {
  label: string;
  val: any;
  onChange: (v: any) => void;
  type?: string;
  placeholder?: string;
  suffix?: string;
}) {
  const [localVal, setLocalVal] = useState(val ?? '');
  const isFocusedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setLocalVal(val ?? '');
    }
  }, [val]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const commit = (raw: string) => {
    onChange(type === 'number' ? (raw === '' ? 0 : parseFloat(raw)) : raw);
  };

  const handleChange = (newVal: string) => {
    setLocalVal(newVal);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => commit(newVal), 750);
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
      commit(String(localVal));
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-[var(--ink)] truncate">{label}</label>
        {suffix && <span className="text-[11px] font-mono text-[var(--ink-subtle)] shrink-0">{suffix}</span>}
      </div>
      <input
        type={type}
        value={localVal}
        onFocus={() => {
          isFocusedRef.current = true;
        }}
        onBlur={handleBlur}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="field-input font-mono tabular-nums"
      />
    </div>
  );
}

function DebouncedTextareaBlock({
  label,
  val,
  onChange,
  placeholder,
  maxLength = 1500
}: {
  label: string;
  val: any;
  onChange: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  const [localVal, setLocalVal] = useState(val ?? '');
  const isFocusedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setLocalVal(val ?? '');
    }
  }, [val]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleChange = (newVal: string) => {
    const trimmed = newVal.slice(0, maxLength);
    setLocalVal(trimmed);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onChange(trimmed), 900);
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
      onChange(String(localVal).slice(0, maxLength));
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-[var(--ink)]">{label}</label>
      <textarea
        rows={3}
        maxLength={maxLength}
        value={localVal}
        onFocus={() => {
          isFocusedRef.current = true;
        }}
        onBlur={handleBlur}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="field-input resize-none leading-relaxed"
      />
    </div>
  );
}

export default function DailyMetrics({ userState, unitSystem, onUpdateInput }: DailyMetricsProps) {
  const inputs: UserInputs = (userState.inputs as UserInputs) || { water: 0 };
  const currentWaterLiters = Number(inputs.water) || 0;
  const targetWaterLiters = userState.profile?.targetWaterLiters || 4.0;
  const waterPercent = Math.min(100, Math.round((currentWaterLiters / targetWaterLiters) * 100));

  const isImperial = unitSystem === 'imperial';

  const quickAdds = isImperial
    ? [
        { label: '8 oz', liters: flOzToLiters(8) },
        { label: '16 oz', liters: flOzToLiters(16) },
        { label: '32 oz', liters: flOzToLiters(32) }
      ]
    : [
        { label: '250 ml', liters: 0.25 },
        { label: '500 ml', liters: 0.5 },
        { label: '1.0 L', liters: 1.0 }
      ];

  const handleAddWater = (deltaLiters: number) => {
    const next = Math.round((currentWaterLiters + deltaLiters) * 100) / 100;
    onUpdateInput('water', next);
  };

  const waterInputVal = isImperial ? litersToFlOz(currentWaterLiters) : Math.round(currentWaterLiters * 100) / 100;

  return (
    <div className="space-y-6">
      {/* Hydration block */}
      <div className="pb-6 border-b border-[var(--line)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Droplets size={18} className="text-sky-600 dark:text-sky-400 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">Hydration</h3>
              <p className="text-xs text-[var(--ink-muted)] font-mono tabular-nums">
                {formatWater(currentWaterLiters, unitSystem)} / {formatWater(targetWaterLiters, unitSystem)} ({waterPercent}%)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {quickAdds.map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => handleAddWater(btn.liters)}
                className="btn-secondary px-2.5 py-1.5 text-xs font-mono tabular-nums"
              >
                <Plus size={12} />
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full h-2 bg-[var(--surface-muted)] rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-600 dark:bg-sky-400 rounded-full transition-all duration-200"
            style={{ width: `${waterPercent}%` }}
          />
        </div>
      </div>

      {/* Numeric & time inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <DebouncedInputBlock
          label="Water total"
          val={waterInputVal}
          onChange={(v) => {
            const num = Number(v) || 0;
            onUpdateInput('water', isImperial ? flOzToLiters(num) : Math.round(num * 100) / 100);
          }}
          type="number"
          suffix={isImperial ? 'fl oz' : 'L'}
          placeholder={isImperial ? '128' : '4.0'}
        />

        <DebouncedInputBlock
          label="Calories burned"
          val={inputs.caloriesBurned}
          onChange={(v) => onUpdateInput('caloriesBurned', v)}
          type="number"
          suffix="kcal"
          placeholder="500"
        />

        <DebouncedInputBlock
          label="Wake time"
          val={inputs.wakeTime}
          onChange={(v) => onUpdateInput('wakeTime', v)}
          type="time"
        />

        <DebouncedInputBlock
          label="Sleep time"
          val={inputs.sleepTime}
          onChange={(v) => onUpdateInput('sleepTime', v)}
          type="time"
        />
      </div>

      {/* Workout & journal notes */}
      <div className="space-y-4 pt-2 border-t border-[var(--line)]">
        <DebouncedTextareaBlock
          label="Workout #1 details"
          val={inputs.workout1Details}
          onChange={(v) => onUpdateInput('workout1Details', v)}
          placeholder="Strength, conditioning, or cardio session details..."
        />

        <DebouncedTextareaBlock
          label="Workout #2 details (outdoors)"
          val={inputs.workout2Details}
          onChange={(v) => onUpdateInput('workout2Details', v)}
          placeholder="Outdoor walk, run, ruck, or bodyweight session..."
        />

        <DebouncedTextareaBlock
          label="Diet & nutrition notes"
          val={inputs.foodNotes}
          onChange={(v) => onUpdateInput('foodNotes', v)}
          placeholder="Meals eaten today — clean, zero cheats, zero alcohol."
        />

        <DebouncedTextareaBlock
          label="10-page reading notes"
          val={inputs.readingNotes}
          onChange={(v) => onUpdateInput('readingNotes', v)}
          placeholder="Book title, pages read, and key takeaway."
        />

        <DebouncedTextareaBlock
          label="Daily reflection"
          val={inputs.dailyNotes}
          onChange={(v) => onUpdateInput('dailyNotes', v)}
          placeholder="What challenged your discipline today?"
        />
      </div>
    </div>
  );
}
