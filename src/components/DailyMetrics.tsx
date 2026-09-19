import React, { useState, useEffect, useRef } from 'react';
import { 
  Droplets, 
  Flame, 
  Clock, 
  Moon, 
  Utensils, 
  BookOpen, 
  Dumbbell, 
  Trees, 
  PenTool, 
  CheckCircle2,
  Plus
} from 'lucide-react';
import { UserState, UserInputs } from '../types';

interface DailyMetricsProps {
  userState: UserState;
  onUpdateInput: (key: string, value: any) => Promise<void>;
}

function DebouncedInputBlock({ 
  label, 
  icon, 
  val, 
  onChange, 
  type = 'text', 
  placeholder,
  suffix
}: { 
  label: string; 
  icon: React.ReactNode; 
  val: any; 
  onChange: (v: any) => void; 
  type?: string; 
  placeholder?: string;
  suffix?: string;
}) {
  const [localVal, setLocalVal] = useState(val ?? '');
  const timerRef = useRef<any>(null);

  useEffect(() => {
    setLocalVal(val ?? '');
  }, [val]);

  const handleChange = (newVal: any) => {
    setLocalVal(newVal);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onChange(type === 'number' ? (newVal === '' ? 0 : parseFloat(newVal)) : newVal);
    }, 600);
  };

  return (
    <div className="bg-white p-4 rounded-xl border border-[var(--line)] shadow-2xs space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] flex items-center gap-1.5">
          {icon}
          {label}
        </label>
        {suffix && <span className="text-[10px] font-mono font-bold text-gray-400">{suffix}</span>}
      </div>
      <div className="relative">
        <input
          type={type}
          value={localVal}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-gray-50/50 focus:bg-white focus:ring-1 focus:ring-[var(--ink)] font-medium"
        />
      </div>
    </div>
  );
}

function DebouncedTextareaBlock({
  label,
  icon,
  val,
  onChange,
  placeholder
}: {
  label: string;
  icon: React.ReactNode;
  val: any;
  onChange: (v: any) => void;
  placeholder?: string;
}) {
  const [localVal, setLocalVal] = useState(val ?? '');
  const timerRef = useRef<any>(null);

  useEffect(() => {
    setLocalVal(val ?? '');
  }, [val]);

  const handleChange = (newVal: string) => {
    setLocalVal(newVal);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onChange(newVal);
    }, 800);
  };

  return (
    <div className="bg-white p-4 rounded-xl border border-[var(--line)] shadow-2xs space-y-2">
      <label className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)] flex items-center gap-1.5">
        {icon}
        {label}
      </label>
      <textarea
        rows={3}
        value={localVal}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-gray-50/50 focus:bg-white focus:ring-1 focus:ring-[var(--ink)] font-medium resize-none"
      />
    </div>
  );
}

export default function DailyMetrics({ userState, onUpdateInput }: DailyMetricsProps) {
  const inputs: UserInputs = (userState.inputs as UserInputs) || { water: 0 };
  const currentWater = Number(inputs.water) || 0;
  const targetWater = userState.profile?.targetWaterLiters || 4.0;
  const waterPercent = Math.min(100, Math.round((currentWater / targetWater) * 100));

  const addWater = (amount: number) => {
    const next = Math.round((currentWater + amount) * 10) / 10;
    onUpdateInput('water', next);
  };

  return (
    <div className="space-y-6">
      {/* Water Hydration Card with Visual Fill */}
      <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <Droplets size={22} />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--ink)]">
                Daily Hydration Tracker
              </h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Target: {targetWater} Liters (1 Gallon). Currently at {currentWater} L ({waterPercent}%)
              </p>
            </div>
          </div>

          {/* Quick-add buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => addWater(0.25)}
              className="px-2.5 py-1.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-xs font-bold rounded-lg border border-cyan-200 transition-colors flex items-center gap-1"
            >
              <Plus size={12} /> 250ml
            </button>
            <button
              type="button"
              onClick={() => addWater(0.5)}
              className="px-2.5 py-1.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-xs font-bold rounded-lg border border-cyan-200 transition-colors flex items-center gap-1"
            >
              <Plus size={12} /> 500ml
            </button>
            <button
              type="button"
              onClick={() => addWater(1.0)}
              className="px-2.5 py-1.5 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
            >
              <Plus size={12} /> 1.0 L
            </button>
          </div>
        </div>

        {/* Hydration Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="w-full h-3 bg-cyan-50 rounded-full overflow-hidden border border-cyan-100">
            <div 
              className="h-full bg-cyan-500 rounded-full transition-all duration-300"
              style={{ width: `${waterPercent}%` }}
            ></div>
          </div>
          <div className="flex justify-between text-[11px] font-mono text-cyan-900 font-semibold">
            <span>0.0 L</span>
            <span>{currentWater} L logged</span>
            <span>{targetWater} L Target</span>
          </div>
        </div>
      </div>

      {/* Grid of Key Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DebouncedInputBlock
          label="Water Intake"
          icon={<Droplets size={14} className="text-cyan-500" />}
          val={inputs.water}
          onChange={(v) => onUpdateInput('water', v)}
          type="number"
          suffix="Liters"
          placeholder="4.0"
        />

        <DebouncedInputBlock
          label="Calories Burned"
          icon={<Flame size={14} className="text-amber-500" />}
          val={inputs.caloriesBurned}
          onChange={(v) => onUpdateInput('caloriesBurned', v)}
          type="number"
          suffix="kcal"
          placeholder="500"
        />

        <DebouncedInputBlock
          label="Wake Time"
          icon={<Clock size={14} className="text-blue-500" />}
          val={inputs.wakeTime}
          onChange={(v) => onUpdateInput('wakeTime', v)}
          type="time"
          placeholder="06:00"
        />

        <DebouncedInputBlock
          label="Sleep Time"
          icon={<Moon size={14} className="text-indigo-500" />}
          val={inputs.sleepTime}
          onChange={(v) => onUpdateInput('sleepTime', v)}
          type="time"
          placeholder="22:30"
        />
      </div>

      {/* Workout logs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DebouncedTextareaBlock
          label="Workout #1 Details (Indoor / Gym / Cardio)"
          icon={<Dumbbell size={14} className="text-blue-500" />}
          val={inputs.workout1Details}
          onChange={(v) => onUpdateInput('workout1Details', v)}
          placeholder="e.g. Chest & Triceps: 4x10 Bench Press, 4x12 Incline DB, Weighted Dips, 15 min Stairmaster"
        />

        <DebouncedTextareaBlock
          label="Workout #2 Details (Strictly Outdoor)"
          icon={<Trees size={14} className="text-emerald-500" />}
          val={inputs.workout2Details}
          onChange={(v) => onUpdateInput('workout2Details', v)}
          placeholder="e.g. 45 min fast ruck / power walk around the park with 20lb pack in 12°C drizzle"
        />
      </div>

      {/* Diet & Reading logs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DebouncedTextareaBlock
          label="Food & Clean Diet Log"
          icon={<Utensils size={14} className="text-amber-500" />}
          val={inputs.foodNotes}
          onChange={(v) => onUpdateInput('foodNotes', v)}
          placeholder="e.g. Meal 1: 4 eggs, spinach, oats. Meal 2: 200g chicken breast, sweet potato, broccoli. Zero cheats, zero alcohol."
        />

        <DebouncedTextareaBlock
          label="10-Page Reading Notes & Takeaways"
          icon={<BookOpen size={14} className="text-indigo-500" />}
          val={inputs.readingNotes}
          onChange={(v) => onUpdateInput('readingNotes', v)}
          placeholder="e.g. Can't Hurt Me by David Goggins (Pages 45-56): The 40% rule when your mind wants to quit."
        />
      </div>

      {/* Daily Reflection */}
      <DebouncedTextareaBlock
        label="Daily Discipline Reflection & Mental Toughness Notes"
        icon={<PenTool size={14} className="text-gray-700" />}
        val={inputs.dailyNotes}
        onChange={(v) => onUpdateInput('dailyNotes', v)}
        placeholder="What challenged your resolve today? How did you execute when motivation dipped?"
      />
    </div>
  );
}
