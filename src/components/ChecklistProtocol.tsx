import React from 'react';
import { Check, CheckCircle2 } from 'lucide-react';
import { UnitSystem, UserState } from '../types';
import { formatWater } from '../utils/unitsAndTime';

interface ChecklistProtocolProps {
  userState: UserState;
  unitSystem: UnitSystem;
  onToggleTask: (taskKey: string, nextValue: boolean) => Promise<void>;
  onCompleteDay: () => Promise<void>;
  completingDay: boolean;
}

export interface TaskMeta {
  key: string;
  title: string;
  description: (waterTargetLabel: string) => string;
  category: string;
}

export const PROTOCOL_TASKS: TaskMeta[] = [
  {
    key: 'diet',
    title: 'Follow a strict diet',
    description: () => 'Stick to your chosen meal plan with zero cheat meals and zero alcohol.',
    category: 'Nutrition'
  },
  {
    key: 'workout1',
    title: '45-minute workout #1',
    description: () => 'First dedicated training session—strength, conditioning, or cardio.',
    category: 'Training'
  },
  {
    key: 'workout2Outdoors',
    title: '45-minute workout #2 (outdoors)',
    description: () => 'Separate session completed completely outdoors regardless of weather.',
    category: 'Outdoors'
  },
  {
    key: 'water',
    title: 'Hit daily water target',
    description: (target) => `Drink ${target} of pure, plain water. Coffee, tea, and shakes do not count.`,
    category: 'Hydration'
  },
  {
    key: 'reading',
    title: 'Read 10 pages of non-fiction',
    description: () => 'Physical book or e-reader only. No audiobooks or fiction.',
    category: 'Reading'
  },
  {
    key: 'progressPic',
    title: 'Take daily progress photo',
    description: () => 'Document your daily commitment and honest physical progress.',
    category: 'Photo'
  }
];

export default function ChecklistProtocol({
  userState,
  unitSystem,
  onToggleTask,
  onCompleteDay,
  completingDay
}: ChecklistProtocolProps) {
  const tasks = userState.tasks || {};
  const completedCount = PROTOCOL_TASKS.filter((t) => !!tasks[t.key]).length;
  const totalTasks = PROTOCOL_TASKS.length;
  const progressPercent = Math.round((completedCount / totalTasks) * 100);
  const allTasksDone = completedCount === totalTasks;
  const targetWaterLabel = formatWater(userState.profile?.targetWaterLiters || 4.0, unitSystem);

  return (
    <div className="space-y-4">
      {/* Summary & Complete Action */}
      <div className="surface-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold tracking-tight text-[var(--ink)]">
              Daily checklist
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {allTasksDone
                ? `All ${totalTasks} rules completed. Submit to advance past Day ${userState.currentDay}.`
                : `${totalTasks - completedCount} of ${totalTasks} tasks remaining for Day ${userState.currentDay}.`}
            </p>
          </div>

          <button
            id="submit-day-log-btn"
            type="button"
            onClick={onCompleteDay}
            disabled={!allTasksDone || completingDay}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
              allTasksDone
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-[var(--surface-muted)] text-[var(--ink-subtle)] border border-[var(--line)]'
            }`}
          >
            <CheckCircle2 size={15} />
            {completingDay ? 'Saving...' : `Complete Day ${userState.currentDay}`}
          </button>
        </div>

        {/* Progress meter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-[var(--ink-muted)]">
              {completedCount} / {totalTasks} completed
            </span>
            <span className="font-semibold text-[var(--ink)]">{progressPercent}%</span>
          </div>
          <div className="w-full h-2 bg-[var(--surface-muted)] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stable ordered task list */}
      <div className="surface-card divide-y divide-[var(--line)] overflow-hidden">
        {PROTOCOL_TASKS.map((task) => {
          const isDone = !!tasks[task.key];
          return (
            <button
              key={task.key}
              id={`task-item-${task.key}`}
              type="button"
              aria-pressed={isDone}
              onClick={() => onToggleTask(task.key, !isDone)}
              className={`w-full text-left px-5 py-4 flex items-start gap-4 transition-colors cursor-pointer ${
                isDone
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/25 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/35'
                  : 'bg-[var(--surface)] hover:bg-[var(--surface-muted)]/60'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-5 h-5 mt-0.5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                  isDone
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-[var(--surface)] border-[var(--ink-subtle)]/50'
                }`}
              >
                {isDone && <Check size={13} strokeWidth={3} />}
              </span>

              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span
                    className={`text-sm font-semibold ${
                      isDone ? 'text-emerald-900 dark:text-emerald-200 line-through' : 'text-[var(--ink)]'
                    }`}
                  >
                    {task.title}
                  </span>
                  <span className="text-[11px] text-[var(--ink-subtle)]">· {task.category}</span>
                </div>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  {task.description(targetWaterLabel)}
                </p>
              </div>

              <span
                className={`text-[11px] font-medium shrink-0 self-center ${
                  isDone ? 'text-emerald-700 dark:text-emerald-400' : 'text-[var(--ink-subtle)]'
                }`}
              >
                {isDone ? 'Done' : 'Pending'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
