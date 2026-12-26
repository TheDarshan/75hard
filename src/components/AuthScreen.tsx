import React, { useState, useMemo } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  Shield,
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  KeyRound,
  Sun,
  Moon,
  ArrowRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Globe
} from 'lucide-react';
import { UnitSystem, UserProfile } from '../types';
import { LegalDocumentType } from './LegalModal';
import {
  detectBrowserTimezone,
  detectDefaultUnitSystem,
  evaluatePassword,
  feetInchesToCm,
  flOzToLiters,
  getTimezoneOptions,
  lbsToKg
} from '../utils/unitsAndTime';

interface AuthScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignupProfileReady: (user: FirebaseUser, profile: UserProfile, displayName: string) => Promise<void>;
  onOpenLegal: (docType: LegalDocumentType) => void;
  setToast: (toast: { message: string; type: 'success' | 'error' } | null) => void;
}

export default function AuthScreen({
  theme,
  onToggleTheme,
  onSignupProfileReady,
  onOpenLegal,
  setToast
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [signupStep, setSignupStep] = useState<1 | 2>(1);

  // Account fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Units & timezone
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(detectDefaultUnitSystem);
  const [timezone, setTimezone] = useState<string>(detectBrowserTimezone);
  const timezoneOptions = useMemo(() => getTimezoneOptions(timezone), [timezone]);

  // Biometrics baseline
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

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Forgot password modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetting, setResetting] = useState(false);

  const passwordCheck = useMemo(() => evaluatePassword(password), [password]);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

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

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setToast({ message: `Welcome, ${cred.user.displayName || 'Athlete'}.`, type: 'success' });
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups for this site and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError('This domain is not yet authorized in Firebase Authentication settings.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('Google sign-in is not enabled in Firebase Console. Please sign in with email and password.');
      } else {
        setAuthError(err?.message || 'Google sign-in failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/user-not-found') {
        setAuthError('Invalid email or password. Please check your credentials or reset your password.');
      } else if (code === 'auth/invalid-email') {
        setAuthError('Please enter a valid email address.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many failed attempts. Please wait a few minutes or reset your password.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('Email/Password sign-in is currently disabled for this project.');
      } else {
        setAuthError(err?.message || 'Sign-in failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupStepOne = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!name.trim() || name.trim().length < 2) {
      setAuthError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (!passwordCheck.isValid) {
      setAuthError('Password must be 8+ characters and include uppercase, lowercase, a number, and a special character.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    if (!acceptedTerms) {
      setAuthError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }

    setSignupStep(2);
  };

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const canonicalHeight =
      unitSystem === 'imperial'
        ? feetInchesToCm(Number(heightFeet) || 0, Number(heightInches) || 0)
        : Number(heightCm);
    const canonicalWeight =
      unitSystem === 'imperial' ? lbsToKg(Number(weightInput) || 0) : Number(weightInput);
    const canonicalWater =
      unitSystem === 'imperial' ? flOzToLiters(Number(targetWaterInput) || 128) : Number(targetWaterInput);

    if (!age || Number(age) < 13 || Number(age) > 120) {
      setAuthError('Please enter an age between 13 and 120.');
      return;
    }
    if (!canonicalHeight || canonicalHeight < 80 || canonicalHeight > 260) {
      setAuthError(unitSystem === 'imperial' ? 'Please enter a valid height (2\'8" to 8\'6").' : 'Please enter a valid height (80–260 cm).');
      return;
    }
    if (!canonicalWeight || canonicalWeight < 25 || canonicalWeight > 350) {
      setAuthError(unitSystem === 'imperial' ? 'Please enter a valid weight (55–770 lbs).' : 'Please enter a valid weight (25–350 kg).');
      return;
    }
    if (!canonicalWater || canonicalWater < 1.5 || canonicalWater > 8) {
      setAuthError(unitSystem === 'imperial' ? 'Please enter a daily water target between 50 and 270 fl oz.' : 'Please enter a daily water target between 1.5 and 8.0 L.');
      return;
    }

    setSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });

      const profileData: UserProfile = {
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
      };

      // Persist pending baseline for after email verification, and send verification link
      await onSignupProfileReady(cred.user, profileData, name.trim());
      await sendEmailVerification(cred.user);
      setToast({ message: `Verification email sent to ${email.trim()}.`, type: 'success' });
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/email-already-in-use') {
        setAuthError('An account with this email already exists. Please sign in instead.');
        setSignupStep(1);
        setMode('login');
      } else if (code === 'auth/weak-password') {
        setAuthError('Password is too weak. Please choose a stronger password.');
        setSignupStep(1);
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('Email/Password registration is currently disabled for this project.');
      } else {
        setAuthError(err?.message || 'Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = (resetEmail || email).trim();
    if (!target) {
      setAuthError('Enter your email address to receive a password reset link.');
      return;
    }
    setResetting(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, target);
      setResetSent(true);
      setToast({ message: `Password reset email sent to ${target}.`, type: 'success' });
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/invalid-email') {
        setAuthError('Please enter a valid email address.');
      } else if (code === 'auth/too-many-requests') {
        setAuthError('Too many reset requests. Please wait a minute before trying again.');
      } else {
        // Avoid enumerating whether an email exists
        setResetSent(true);
      }
    } finally {
      setResetting(false);
    }
  };

  const strengthBarColor =
    passwordCheck.label === 'Strong'
      ? 'bg-emerald-500'
      : passwordCheck.label === 'Fair'
      ? 'bg-amber-500'
      : 'bg-red-500';

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Minimal top header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="font-bold text-lg tracking-tight whitespace-nowrap shrink-0" style={{ fontFamily: 'var(--font-display)' }}>
          75 Hard Tracker
        </span>
        <button
          id="auth-theme-toggle"
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </header>

      {/* Main split / centered layout */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Editorial context column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[var(--ink-subtle)] tracking-wide">
                Personal Discipline Journal · 75 Consecutive Days
              </p>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-[var(--ink)]">
                Six daily rules. Zero compromises.
              </h1>
              <p className="text-base text-[var(--ink-muted)] leading-relaxed max-w-lg">
                Track your diet, two 45-minute workouts, gallon of water, ten pages of non-fiction, and daily progress
                photo in a private, verified account built for your local timezone and preferred units.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-4 border-t border-[var(--line)]">
              <div>
                <div className="text-xl font-bold font-mono tabular-nums text-[var(--ink)]">75</div>
                <div className="text-xs text-[var(--ink-subtle)] mt-0.5">Consecutive days</div>
              </div>
              <div>
                <div className="text-xl font-bold font-mono tabular-nums text-[var(--ink)]">6</div>
                <div className="text-xs text-[var(--ink-subtle)] mt-0.5">Daily non-negotiables</div>
              </div>
              <div>
                <div className="text-xl font-bold font-mono tabular-nums text-[var(--ink)]">100%</div>
                <div className="text-xs text-[var(--ink-subtle)] mt-0.5">Private per account</div>
              </div>
            </div>
          </div>

          {/* Auth card column */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="surface-card p-6 sm:p-8 space-y-6">
              {/* Mode tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--surface-muted)]">
                <button
                  id="auth-tab-login"
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setSignupStep(1);
                    setAuthError(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-2xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  id="auth-tab-signup"
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setSignupStep(1);
                    setAuthError(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'signup'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-2xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/40 text-xs font-medium text-red-800 dark:text-red-200 leading-relaxed flex items-start gap-2"
                >
                  <Shield size={15} className="shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                  <span>{authError}</span>
                </div>
              )}

              {/* Google sign in on step 1 */}
              {(mode === 'login' || signupStep === 1) && (
                <>
                  <button
                    id="google-signin-btn"
                    type="button"
                    disabled={submitting}
                    onClick={handleGoogleSignIn}
                    className="btn-secondary w-full py-2.5 text-sm font-medium"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                    </svg>
                    Continue with Google
                  </button>

                  <div className="relative flex items-center">
                    <div className="flex-1 border-t border-[var(--line)]" />
                    <span className="px-3 text-xs text-[var(--ink-subtle)]">or with email</span>
                    <div className="flex-1 border-t border-[var(--line)]" />
                  </div>
                </>
              )}

              {/* LOGIN FORM */}
              {mode === 'login' && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="auth-email-input" className="block text-xs font-semibold text-[var(--ink)]">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
                      <input
                        id="auth-email-input"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="field-input pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="auth-password-input" className="block text-xs font-semibold text-[var(--ink)]">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowResetModal(true);
                          setResetSent(false);
                          setResetEmail(email);
                        }}
                        className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
                      <input
                        id="auth-password-input"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="field-input pl-9 pr-10"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <button id="auth-submit-btn" type="submit" disabled={submitting} className="btn-primary w-full py-3">
                    {submitting ? 'Signing in...' : 'Sign In'}
                    {!submitting && <ArrowRight size={15} />}
                  </button>
                </form>
              )}

              {/* SIGNUP STEP 1: ACCOUNT CREDENTIALS */}
              {mode === 'signup' && signupStep === 1 && (
                <form onSubmit={handleSignupStepOne} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="auth-name-input" className="block text-xs font-semibold text-[var(--ink)]">
                      Full name
                    </label>
                    <div className="relative">
                      <UserIcon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
                      <input
                        id="auth-name-input"
                        type="text"
                        autoComplete="name"
                        maxLength={128}
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="field-input pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="auth-email-input" className="block text-xs font-semibold text-[var(--ink)]">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
                      <input
                        id="auth-email-input"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="field-input pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="auth-password-input" className="block text-xs font-semibold text-[var(--ink)]">
                      Password
                    </label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
                      <input
                        id="auth-password-input"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a strong password"
                        className="field-input pl-9 pr-10"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>

                    {password.length > 0 && (
                      <div className="pt-1.5 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--ink-subtle)]">Strength</span>
                          <span
                            className={`font-semibold ${
                              passwordCheck.label === 'Strong'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : passwordCheck.label === 'Fair'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {passwordCheck.label}
                          </span>
                        </div>
                        <div className="flex gap-1 h-1.5">
                          {[1, 2, 3, 4, 5].map((lvl) => (
                            <div
                              key={lvl}
                              className={`flex-1 rounded-full transition-colors ${
                                passwordCheck.score >= lvl ? strengthBarColor : 'bg-[var(--surface-muted)]'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                          {[
                            { ok: passwordCheck.hasMinLength, text: '8+ characters' },
                            { ok: passwordCheck.hasUpper, text: 'Uppercase letter' },
                            { ok: passwordCheck.hasLower, text: 'Lowercase letter' },
                            { ok: passwordCheck.hasNumber, text: 'One number' },
                            { ok: passwordCheck.hasSymbol, text: 'Special character' }
                          ].map((rule) => (
                            <span
                              key={rule.text}
                              className={`inline-flex items-center gap-1 ${
                                rule.ok
                                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                  : 'text-[var(--ink-subtle)]'
                              }`}
                            >
                              <Check size={11} className={rule.ok ? 'opacity-100' : 'opacity-30'} />
                              {rule.text}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="auth-confirm-password-input" className="block text-xs font-semibold text-[var(--ink)]">
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
                      <input
                        id="auth-confirm-password-input"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="field-input pl-9 pr-10"
                      />
                      <button
                        type="button"
                        aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] hover:text-[var(--ink)] cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {confirmPassword.length > 0 && !passwordsMatch && (
                      <p className="text-[11px] text-red-600 dark:text-red-400">Passwords do not match.</p>
                    )}
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-[var(--ink-muted)] cursor-pointer pt-1">
                    <input
                      id="auth-terms-checkbox"
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 rounded border-[var(--line)] accent-[var(--ink)]"
                    />
                    <span>
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLegal('terms')}
                        className="underline font-medium text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        Terms of Service
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLegal('privacy')}
                        className="underline font-medium text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        Privacy Policy
                      </button>
                      .
                    </span>
                  </label>

                  <button id="auth-next-step-btn" type="submit" className="btn-primary w-full py-3">
                    Continue to baseline metrics
                    <ArrowRight size={15} />
                  </button>
                </form>
              )}

              {/* SIGNUP STEP 2: BASELINE BIOMETRICS, UNITS & TIMEZONE */}
              {mode === 'signup' && signupStep === 2 && (
                <form onSubmit={handleCompleteSignup} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-[var(--ink)]">Step 2 of 2 · Baseline metrics</h2>
                      <p className="text-xs text-[var(--ink-subtle)]">Saved privately to track your 75-day delta.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSignupStep(1)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      <ArrowLeft size={13} /> Back
                    </button>
                  </div>

                  {/* Unit toggle */}
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--surface-muted)]">
                    <button
                      type="button"
                      onClick={() => handleUnitSwitch('metric')}
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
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
                      className={`py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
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
                      <label htmlFor="signup-age-input" className="block text-xs font-semibold text-[var(--ink)]">
                        Age
                      </label>
                      <input
                        id="signup-age-input"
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
                      <label htmlFor="signup-gender-select" className="block text-xs font-semibold text-[var(--ink)]">
                        Sex / Gender
                      </label>
                      <select
                        id="signup-gender-select"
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
                        <label htmlFor="signup-height-cm" className="block text-xs font-semibold text-[var(--ink)]">
                          Height (cm)
                        </label>
                        <input
                          id="signup-height-cm"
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
                            placeholder="ft"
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
                            placeholder="in"
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label htmlFor="signup-weight-input" className="block text-xs font-semibold text-[var(--ink)]">
                        Weight ({unitSystem === 'imperial' ? 'lbs' : 'kg'})
                      </label>
                      <input
                        id="signup-weight-input"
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
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="signup-bodyfat-slider" className="font-semibold text-[var(--ink)]">
                        Estimated body fat
                      </label>
                      <span className="font-mono tabular-nums font-bold text-[var(--accent)]">{bodyFat}%</span>
                    </div>
                    <input
                      id="signup-bodyfat-slider"
                      type="range"
                      min={5}
                      max={50}
                      step={0.5}
                      value={bodyFat}
                      onChange={(e) => setBodyFat(parseFloat(e.target.value))}
                      className="w-full accent-[var(--accent)] cursor-pointer"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="signup-water-input" className="block text-xs font-semibold text-[var(--ink)]">
                        Daily water ({unitSystem === 'imperial' ? 'fl oz' : 'L'})
                      </label>
                      <input
                        id="signup-water-input"
                        type="number"
                        step={unitSystem === 'imperial' ? '1' : '0.1'}
                        required
                        value={targetWaterInput}
                        onChange={(e) => setTargetWaterInput(parseFloat(e.target.value) || 0)}
                        className="field-input font-mono tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="signup-timezone-select" className="flex items-center gap-1 text-xs font-semibold text-[var(--ink)]">
                        <Globe size={12} className="text-[var(--ink-subtle)]" />
                        Timezone
                      </label>
                      <select
                        id="signup-timezone-select"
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

                  <button id="auth-complete-signup-btn" type="submit" disabled={submitting} className="btn-primary w-full py-3">
                    {submitting ? 'Creating account...' : 'Create Account & Verify Email'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Quiet footer */}
      <footer className="py-5 px-6 border-t border-[var(--line)]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--ink-subtle)]">
          <span>75 Hard Tracker · Personal discipline journal</span>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[var(--ink)] cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[var(--ink)] cursor-pointer">
              Terms of Service
            </button>
          </div>
        </div>
      </footer>

      {/* Forgot password modal */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowResetModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Reset password"
        >
          <div className="surface-card max-w-md w-full p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[var(--accent)] flex items-center justify-center shrink-0">
                <KeyRound size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--ink)]">Reset password</h2>
                <p className="text-xs text-[var(--ink-subtle)]">We will email a recovery link if the account exists.</p>
              </div>
            </div>

            {resetSent ? (
              <div className="p-4 rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-xs space-y-1.5 text-emerald-900 dark:text-emerald-200">
                <div className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 size={15} /> Check your inbox
                </div>
                <p>If an account is registered for {resetEmail || email}, you will receive a password reset link shortly.</p>
              </div>
            ) : (
              <form onSubmit={handlePasswordReset} className="space-y-3">
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="field-input pl-9"
                  />
                </div>
                <button type="submit" disabled={resetting} className="btn-primary w-full py-2.5">
                  {resetting ? 'Sending...' : 'Send reset link'}
                </button>
              </form>
            )}

            <div className="flex justify-end pt-2 border-t border-[var(--line)]">
              <button type="button" onClick={() => setShowResetModal(false)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
