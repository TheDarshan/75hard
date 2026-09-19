import React from 'react';
import { Shield, Flame, BookOpen, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function RulesModal() {
  const rules = [
    {
      title: "1. Follow a Structured Diet",
      details: "Choose a healthy eating plan suited to your physical goals (e.g. caloric deficit, clean whole foods, paleo, keto, high protein). No cheat meals whatsoever. Absolute ZERO alcohol for the entire 75 days."
    },
    {
      title: "2. Two 45-Minute Workouts Daily",
      details: "Complete two distinct 45-minute exercise sessions every single day. They cannot be performed back-to-back. At least ONE of the two workouts MUST take place outdoors, regardless of rain, snow, heat, or cold."
    },
    {
      title: "3. Drink 1 Gallon (approx 3.8-4.0 L) of Plain Water",
      details: "Only pure water counts. No crystal light, no protein shakes, no teas, and no coffee count toward this total. Pace your drinking steadily across the day."
    },
    {
      title: "4. Read 10 Pages of Non-Fiction",
      details: "Must be a physical book or e-reader (Kindle). Must be non-fiction, personal development, business, history, or philosophy. Fiction and audiobooks are strictly forbidden."
    },
    {
      title: "5. Take a Daily Progress Photo",
      details: "Every day without exception. This provides tangible proof of your physical transformation and builds daily adherence."
    },
    {
      title: "The Iron Rule: Zero Compromises",
      details: "If you fail or skip ANY part of ANY task, whether on Day 3 or Day 74, your score resets to Day 1. There are no rest days, no roll-overs, and no excuses."
    }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-[var(--line)] p-6 sm:p-8 shadow-2xs">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-gray-100">
          <div className="w-12 h-12 rounded-xl bg-[var(--ink)] text-white flex items-center justify-center">
            <Shield size={24} className="text-amber-400" />
          </div>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tight text-[var(--ink)]">
              The 75 Hard Protocol Rules
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Created by Andy Frisella. A mental toughness program, not just a fitness challenge.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((r, i) => (
            <div 
              key={i} 
              className={`p-5 rounded-xl border ${
                i === 5 
                  ? 'bg-red-50/50 border-red-200 md:col-span-2' 
                  : 'bg-gray-50/70 border-gray-200/80'
              }`}
            >
              <h3 className={`text-sm font-extrabold uppercase tracking-wide mb-1.5 flex items-center gap-2 ${
                i === 5 ? 'text-red-900' : 'text-[var(--ink)]'
              }`}>
                {i === 5 ? <AlertTriangle size={16} className="text-red-600" /> : <CheckCircle2 size={16} className="text-emerald-600" />}
                {r.title}
              </h3>
              <p className={`text-xs leading-relaxed ${i === 5 ? 'text-red-800' : 'text-[var(--ink-muted)]'}`}>
                {r.details}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 p-4 bg-gray-900 text-white rounded-xl flex items-start gap-4">
          <Flame size={24} className="text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-1">
              Mental Toughness Invariant
            </h4>
            <p className="text-xs text-gray-300 leading-relaxed">
              "75 Hard is about proving to yourself that when you say you are going to do something, you execute without hesitation. Weather doesn't matter. Mood doesn't matter. Fatigue doesn't matter."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
