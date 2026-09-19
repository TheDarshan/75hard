import React from 'react';
import { 
  Check, 
  Utensils, 
  Dumbbell, 
  Trees, 
  Droplets, 
  BookOpen, 
  Camera, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ArrowRight,
  LogOut
} from 'lucide-react';
import { UserState } from '../types';

interface ChecklistProtocolProps {
  userState: UserState;
  onToggleTask: (taskKey: string, nextValue: boolean) => Promise<void>;
  onCompleteDay: () => Promise<void>;
  completingDay: boolean;
}

interface TaskMeta {
  key: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  category: string;
}

export const PROTOCOL_TASKS: TaskMeta[] = [
  {
    key: 'diet',
    title: 'Follow a Strict Diet',
    description: 'Zero cheat meals, zero sugar spikes, absolute zero alcohol. Discipline in fuel.',
    icon: <Utensils size={18} className="text-amber-500" />,
    category: 'Nutrition'
  },
  {
    key: 'workout1',
    title: '45-Min Workout #1',
    description: 'First dedicated exercise block. Weightlifting, circuit, run, or intense conditioning.',
    icon: <Dumbbell size={18} className="text-blue-500" />,
    category: 'Physical'
  },
  {
    key: 'workout2Outdoors',
    title: '45-Min Workout #2 (Outdoors)',
    description: 'Must be completed completely outside. Rain, cold, wind or sun — no exceptions.',
    icon: <Trees size={18} className="text-emerald-500" />,
    category: 'Mental Grit'
  },
  {
    key: 'water',
    title: 'Drink 1 Gallon of Water (3.8L - 4.0L)',
    description: 'Only pure plain water. Tea, pre-workout, and coffee do not count towards the gallon.',
    icon: <Droplets size={18} className="text-cyan-500" />,
    category: 'Hydration'
  },
  {
    key: 'reading',
    title: 'Read 10 Pages (Non-Fiction)',
    description: 'Educational, business, mindset or self-improvement book. No audiobooks or fiction.',
    icon: <BookOpen size={18} className="text-indigo-500" />,
    category: 'Mindset'
  },
  {
    key: 'progressPic',
    title: 'Daily Progress Photo & Weigh-in',
    description: 'Take an honest daily physical progress photo to document transformation.',
    icon: <Camera size={18} className="text-rose-500" />,
    category: 'Accountability'
  }
];

export default function ChecklistProtocol({
  userState,
  onToggleTask,
  onCompleteDay,
  completingDay
}: ChecklistProtocolProps) {
  const tasks = userState.tasks || {};
  const completedCount = PROTOCOL_TASKS.filter(t => !!tasks[t.key]).length;
  const totalTasks = PROTOCOL_TASKS.length;
  const progressPercent = Math.round((completedCount / totalTasks) * 100);
  const allTasksDone = completedCount === totalTasks;

  return (
    <div className="space-y-6">
      {/* Header with Day Status & Complete Action */}
      <div className="bg-white rounded-xl border border-[var(--line)] p-6 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-lg font-black uppercase tracking-tight text-[var(--ink)]">
                Today's Protocol Execution
              </h2>
              <span className="badge-minimal">DAY {userState.currentDay}</span>
            </div>
            <p className="text-xs text-[var(--ink-muted)]">
              {allTasksDone 
                ? "Every rule conquered for today! Submit to lock in Day " + userState.currentDay + "."
                : `${totalTasks - completedCount} non-negotiable tasks remaining before the day ends.`
              }
            </p>
          </div>

          <button
            id="submit-day-log-btn"
            onClick={onCompleteDay}
            disabled={!allTasksDone || completingDay}
            className={`px-5 py-3 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-sm ${
              allTasksDone
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer ring-2 ring-emerald-400/40 animate-pulse'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
            }`}
          >
            {completingDay ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
            ) : (
              <>
                <CheckCircle2 size={16} />
                Submit & Complete Day {userState.currentDay}
              </>
            )}
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 space-y-1.5">
          <div className="flex justify-between text-xs font-bold text-[var(--ink)]">
            <span className="font-mono">{completedCount} of {totalTasks} Tasks Complete</span>
            <span className="font-mono text-emerald-600">{progressPercent}%</span>
          </div>
          <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden border border-gray-200/60">
            <div 
              className="h-full bg-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Protocol Items List - Stable Order */}
      <div className="space-y-3">
        {PROTOCOL_TASKS.map((task) => {
          const isDone = !!tasks[task.key];
          return (
            <div
              key={task.key}
              id={`task-item-${task.key}`}
              onClick={() => onToggleTask(task.key, !isDone)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-4 select-none ${
                isDone
                  ? 'bg-emerald-50/40 border-emerald-300/80 shadow-2xs'
                  : 'bg-white border-[var(--line)] hover:border-gray-400 shadow-2xs'
              }`}
            >
              {/* Checkbox */}
              <div 
                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors border ${
                  isDone 
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs' 
                    : 'bg-white border-gray-300 hover:border-gray-500'
                }`}
              >
                {isDone && <Check size={16} strokeWidth={3} />}
              </div>

              {/* Icon & Details */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="p-1 rounded bg-gray-100 shrink-0">
                    {task.icon}
                  </span>
                  <span className={`text-sm font-bold tracking-tight ${isDone ? 'text-emerald-950 line-through' : 'text-[var(--ink)]'}`}>
                    {task.title}
                  </span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.2 rounded bg-gray-100 text-gray-600">
                    {task.category}
                  </span>
                </div>
                <p className={`text-xs leading-relaxed ${isDone ? 'text-emerald-800/80' : 'text-[var(--ink-muted)]'}`}>
                  {task.description}
                </p>
              </div>

              {/* Status Badge */}
              <div className="shrink-0 self-center">
                <span className={`text-[11px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isDone 
                    ? 'bg-emerald-100 text-emerald-800' 
                    : 'bg-gray-100 text-gray-500'
                }`}>
                  {isDone ? 'Conquered' : 'Pending'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
