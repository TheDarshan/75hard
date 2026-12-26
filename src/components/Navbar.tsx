import React from 'react';
import { LogOut, Sun, Moon } from 'lucide-react';

export type Screen = 'dashboard' | 'progress' | 'rules' | 'settings';

interface NavbarProps {
  currentScreen: Screen;
  setCurrentScreen: (screen: Screen) => void;
  onSignOut: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const NAV_ITEMS: { id: Screen; label: string }[] = [
  { id: 'dashboard', label: 'Protocol' },
  { id: 'progress', label: 'Progress' },
  { id: 'rules', label: 'Rules' },
  { id: 'settings', label: 'Settings' }
];

export default function Navbar({
  currentScreen,
  setCurrentScreen,
  onSignOut,
  theme,
  onToggleTheme
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[var(--surface)]/95 backdrop-blur-xs border-b border-[var(--line)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 sm:gap-8 h-14 sm:h-16">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setCurrentScreen('dashboard')}
            className="text-base sm:text-lg font-extrabold tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            75 Hard Tracker
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const active = currentScreen === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}-btn`}
                  type="button"
                  onClick={() => setCurrentScreen(item.id)}
                  className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[var(--ink)] border-[var(--ink)]'
                      : 'text-[var(--ink-muted)] border-transparent hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme switch & sign out */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              id="navbar-theme-toggle"
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="p-2 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              id="navbar-signout-btn"
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs font-semibold text-[var(--ink-muted)] hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav className="flex md:hidden items-center justify-between gap-2 pb-2.5 overflow-x-auto" aria-label="Mobile primary">
          {NAV_ITEMS.map((item) => {
            const active = currentScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentScreen(item.id)}
                className={`flex-1 py-1.5 px-2 rounded-md text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-muted)] text-[var(--ink)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
