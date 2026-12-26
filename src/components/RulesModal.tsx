import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { UnitSystem } from '../types';
import { formatWater } from '../utils/unitsAndTime';

interface RulesModalProps {
  unitSystem: UnitSystem;
  targetWaterLiters: number;
}

export default function RulesModal({ unitSystem, targetWaterLiters }: RulesModalProps) {
  const waterLabel = formatWater(targetWaterLiters || 4.0, unitSystem);

  const rules = [
    {
      title: '01. Follow a structured diet',
      details:
        'Pick a healthy eating plan aligned with your goals. Zero cheat meals and zero alcohol for all 75 consecutive days.'
    },
    {
      title: '02. Two 45-minute workouts daily',
      details:
        'Complete two separate 45-minute exercise sessions every day (not back-to-back). At least one must be outdoors regardless of weather.'
    },
    {
      title: `03. Drink ${waterLabel} of plain water`,
      details:
        'Only plain water counts toward your daily target. Coffee, tea, soda, and protein shakes do not count.'
    },
    {
      title: '04. Read 10 pages of non-fiction',
      details:
        'Physical book or e-reader only. Focus on personal development, business, history, or biography. No audiobooks or fiction.'
    },
    {
      title: '05. Take a daily progress photo',
      details:
        'Every day without exception to build honest accountability and document your transformation.'
    },
    {
      title: 'The Iron Rule: Zero compromises',
      details:
        'If you miss any part of any task on any day—even Day 74—you reset honestly to Day 1. No rest days, no carry-overs.'
    }
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="surface-card p-6 sm:p-8 space-y-6">
        <div className="pb-5 border-b border-[var(--line)] space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-[var(--ink)]">
            The 75 Hard protocol rules
          </h2>
          <p className="text-sm text-[var(--ink-muted)]">
            A mental toughness framework created by Andy Frisella. Simple rules executed without negotiation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((r, i) => {
            const isIronRule = i === rules.length - 1;
            return (
              <div
                key={r.title}
                className={`p-5 rounded-xl border ${
                  isIronRule
                    ? 'md:col-span-2 border-red-200 dark:border-red-900/70 bg-red-50/50 dark:bg-red-950/30'
                    : 'border-[var(--line)] bg-[var(--bg)]'
                }`}
              >
                <h3
                  className={`text-sm font-bold flex items-center gap-2 mb-1.5 ${
                    isIronRule ? 'text-red-900 dark:text-red-300' : 'text-[var(--ink)]'
                  }`}
                >
                  {isIronRule ? (
                    <AlertTriangle size={16} className="text-red-600 dark:text-red-400 shrink-0" />
                  ) : (
                    <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  {r.title}
                </h3>
                <p
                  className={`text-xs leading-relaxed ${
                    isIronRule ? 'text-red-800 dark:text-red-200/90' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {r.details}
                </p>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-[var(--ink-subtle)] pt-4 border-t border-[var(--line)] leading-relaxed">
          Safety notice: Consult a healthcare professional before starting any intensive exercise, nutrition, or
          hydration routine. This app is a personal logging tool, not medical advice.
        </p>
      </div>
    </div>
  );
}
