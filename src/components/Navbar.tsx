import React from 'react';
import { 
  Flame, 
  CheckCircle2, 
  Calendar, 
  User, 
  LogOut, 
  Bell, 
  BookOpen, 
  Settings, 
  Activity,
  Layers
} from 'lucide-react';
import { UserState } from '../types';

interface NavbarProps {
  userState: UserState;
  currentScreen: 'dashboard' | 'progress' | 'rules' | 'settings';
  setCurrentScreen: (screen: 'dashboard' | 'progress' | 'rules' | 'settings') => void;
  onSignOut: () => void;
  pendingTasksCount: number;
}

export default function Navbar({ 
  userState, 
  currentScreen, 
  setCurrentScreen, 
  onSignOut,
  pendingTasksCount 
}: NavbarProps) {
  const isComplete = Object.values(userState.tasks || {}).every(Boolean);

  return (
    <nav className="bg-white border-b border-[var(--line)] sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand & Day Status */}
          <div className="flex items-center gap-4">
            <div 
              onClick={() => setCurrentScreen('dashboard')}
              className="flex items-center gap-2 cursor-pointer select-none"
            >
              <div className="w-9 h-9 rounded-xl bg-[var(--ink)] text-white flex items-center justify-center font-black text-sm tracking-tighter shadow-2xs">
                75
              </div>
              <div className="hidden sm:block">
                <span className="font-extrabold tracking-tight text-sm uppercase text-[var(--ink)] block leading-none">
                  75 HARD
                </span>
                <span className="text-[10px] tracking-widest text-[var(--ink-muted)] font-mono uppercase">
                  DISCIPLINE ENGINE
                </span>
              </div>
            </div>

            <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>

            {/* Day & Streak Pills */}
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black tracking-wider bg-[var(--ink)] text-white shadow-2xs">
                <Calendar size={12} className="text-amber-400" />
                DAY {userState.currentDay} / 75
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200">
                <Flame size={12} className="text-amber-500 fill-amber-500" />
                {userState.streak} STREAK
              </span>

              {userState.restarts > 0 && (
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono text-gray-500 bg-gray-100">
                  {userState.restarts} {userState.restarts === 1 ? 'restart' : 'restarts'}
                </span>
              )}
            </div>
          </div>

          {/* Navigation Links */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              id="nav-dashboard-btn"
              onClick={() => setCurrentScreen('dashboard')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                currentScreen === 'dashboard'
                  ? 'bg-gray-100 text-[var(--ink)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-gray-50'
              }`}
            >
              <Layers size={14} />
              <span className="hidden md:inline">Protocol</span>
            </button>

            <button
              id="nav-progress-btn"
              onClick={() => setCurrentScreen('progress')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                currentScreen === 'progress'
                  ? 'bg-gray-100 text-[var(--ink)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-gray-50'
              }`}
            >
              <Activity size={14} />
              <span className="hidden md:inline">Biometrics & Grid</span>
            </button>

            <button
              id="nav-rules-btn"
              onClick={() => setCurrentScreen('rules')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                currentScreen === 'rules'
                  ? 'bg-gray-100 text-[var(--ink)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-gray-50'
              }`}
            >
              <BookOpen size={14} />
              <span className="hidden md:inline">Rules</span>
            </button>

            <button
              id="nav-settings-btn"
              onClick={() => setCurrentScreen('settings')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                currentScreen === 'settings'
                  ? 'bg-gray-100 text-[var(--ink)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-gray-50'
              }`}
            >
              <Settings size={14} />
              <span className="hidden md:inline">Settings</span>
            </button>

            <div className="h-5 w-px bg-gray-200 mx-1"></div>

            {/* Notification Bell Badge */}
            <div 
              className="relative cursor-pointer p-2 text-gray-500 hover:text-[var(--ink)] transition-colors rounded-lg hover:bg-gray-100"
              title={pendingTasksCount > 0 ? `${pendingTasksCount} tasks remaining today` : "All tasks completed!"}
              onClick={() => setCurrentScreen('dashboard')}
            >
              <Bell size={18} />
              {pendingTasksCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center ring-2 ring-white animate-pulse">
                  {pendingTasksCount}
                </span>
              )}
              {pendingTasksCount === 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white"></span>
              )}
            </div>

            {/* User Profile & Sign Out */}
            <div className="flex items-center gap-2 pl-2">
              <span className="text-xs font-bold text-[var(--ink)] hidden lg:inline max-w-[120px] truncate">
                {userState.name}
              </span>
              <button
                id="navbar-signout-btn"
                onClick={onSignOut}
                title="Sign out of account"
                className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
