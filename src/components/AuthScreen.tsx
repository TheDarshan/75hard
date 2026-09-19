import React, { useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  updateProfile 
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { Shield, Flame, CheckCircle2, ArrowRight, Lock, Mail, User as UserIcon, Activity } from 'lucide-react';
import { UserProfile } from '../types';

interface AuthScreenProps {
  onCompleteProfileNeeded: (user: any, profile?: Partial<UserProfile>) => void;
  onStartLocalMode?: (name: string, email: string, profile: Partial<UserProfile>) => void;
  setToast: (toast: { message: string; type: 'success' | 'error' } | null) => void;
}

export default function AuthScreen({ onCompleteProfileNeeded, onStartLocalMode, setToast }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  
  // Step 2 onboarding fields for sign-up
  const [signupStep, setSignupStep] = useState<1 | 2>(1);
  const [age, setAge] = useState<number | ''>(24);
  const [height, setHeight] = useState<number | ''>(175); // cm
  const [weight, setWeight] = useState<number | ''>(75); // kg
  const [bodyFat, setBodyFat] = useState<number | ''>(18); // %
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [targetWater, setTargetWater] = useState<number>(4.0);

  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingLocalPayload, setPendingLocalPayload] = useState<{
    name: string;
    email: string;
    profile: UserProfile;
  } | null>(null);

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setToast({ message: `Welcome ${cred.user.displayName || 'Champion'}!`, type: 'success' });
    } catch (err: any) {
      console.error('Google Sign-in error:', err);
      const isOpNotAllowed = err.code === 'auth/operation-not-allowed' || err.message?.includes('operation-not-allowed');
      if (isOpNotAllowed) {
        setAuthError('Google sign-in is not enabled for this Firebase project. You can start in Local Mode below.');
      } else {
        setAuthError(err.message || 'Google sign-in failed');
      }
      setToast({ message: 'Google sign-in failed', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextStepOrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (mode === 'login') {
      if (!email || !password) {
        setAuthError('Please enter both email and password.');
        return;
      }
      setSubmitting(true);
      try {
        await signInWithEmailAndPassword(auth, email, password);
        setToast({ message: 'Welcome back! Lock in.', type: 'success' });
      } catch (err: any) {
        console.error('Login error:', err);
        const code = err.code || '';
        let msg = 'Failed to sign in. Please verify your credentials.';
        if (code === 'auth/operation-not-allowed' || err.message?.includes('operation-not-allowed')) {
          if (onStartLocalMode) {
            onStartLocalMode(email.split('@')[0] || 'Athlete', email, { age: 25, height: 175, weight: 75, bodyFat: 18, gender: 'male', targetWaterLiters: 4.0 });
            setToast({ message: 'Signed in to Local Vault Mode! Protocol active.', type: 'success' });
            return;
          }
          msg = 'Email/Password sign-in is not yet enabled in Firebase Console. You can use Quick Start below to access Local Vault Mode.';
        } else if (code.includes('user-not-found') || code.includes('invalid-credential')) {
          msg = 'Invalid email or password.';
        } else if (code.includes('wrong-password')) {
          msg = 'Incorrect password.';
        }
        setAuthError(msg);
        setToast({ message: msg, type: 'error' });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // SIGN UP FLOW
    if (signupStep === 1) {
      if (!name.trim()) {
        setAuthError('Please enter your name.');
        return;
      }
      if (!email.trim() || !password) {
        setAuthError('Please provide a valid email and password.');
        return;
      }
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters long.');
        return;
      }
      // Move to Biometric Onboarding Step
      setSignupStep(2);
      return;
    }

    // Step 2: Finalize Account Creation with Profile
    if (!age || Number(age) < 12 || Number(age) > 110) {
      setAuthError('Please enter a valid age between 12 and 110.');
      return;
    }
    if (!height || Number(height) < 80 || Number(height) > 260) {
      setAuthError('Please enter a valid height in cm (e.g. 175 cm).');
      return;
    }
    if (!weight || Number(weight) < 30 || Number(weight) > 350) {
      setAuthError('Please enter a valid current weight in kg (e.g. 75 kg).');
      return;
    }
    if (bodyFat === '' || Number(bodyFat) < 3 || Number(bodyFat) > 65) {
      setAuthError('Please enter a realistic estimated body fat % (between 3% and 65%).');
      return;
    }

    const profileData: UserProfile = {
      age: Number(age),
      height: Number(height),
      weight: Number(weight),
      bodyFat: Number(bodyFat),
      gender,
      targetWaterLiters: targetWater || 4.0,
      createdAt: new Date().toISOString()
    };

    setSubmitting(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: name.trim() });
      
      onCompleteProfileNeeded(userCredential.user, profileData);
      setToast({ message: 'Cloud account initialized. Day 1 starts now.', type: 'success' });
    } catch (err: any) {
      console.error('Registration error:', err);
      const isOpNotAllowed = err.code === 'auth/operation-not-allowed' || err.message?.includes('operation-not-allowed');
      
      if (isOpNotAllowed) {
        // Automatically activate seamless Local Vault mode so user never gets blocked by Firebase console configuration
        if (onStartLocalMode) {
          onStartLocalMode(name.trim() || 'Athlete', email.trim() || 'athlete@local.vault', profileData);
          setToast({ 
            message: 'Signed up in Local Vault Mode! Protocol unlocked.', 
            type: 'success' 
          });
          return;
        }

        setPendingLocalPayload({
          name: name.trim() || 'Athlete',
          email: email.trim() || 'local@athlete.internal',
          profile: profileData
        });
        setAuthError('Firebase Email/Password provider is not yet enabled in the Firebase Console. You can immediately launch your protocol in Local Vault Mode below!');
        setToast({ message: 'Cloud auth disabled. You can start in Local Mode.', type: 'error' });
      } else {
        let msg = err.message || 'Registration failed.';
        if (err.code === 'auth/email-already-in-use') {
          msg = 'An account with this email already exists. Please log in.';
          setSignupStep(1);
          setMode('login');
        }
        setAuthError(msg);
        setToast({ message: msg, type: 'error' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[var(--ink)] text-white shadow-md mb-4">
          <Flame size={28} className="text-amber-400" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)] uppercase">
          75 HARD PROTOCOL
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)] font-medium max-w-sm mx-auto">
          Private, zero-compromise discipline platform. Track every rule, lock in your metrics, conquer the 75 days.
        </p>

        {/* Mode Switcher */}
        <div className="mt-6 inline-flex p-1 bg-gray-200/80 rounded-lg">
          <button
            id="tab-signup-btn"
            type="button"
            onClick={() => { setMode('signup'); setSignupStep(1); setAuthError(null); }}
            className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-all ${
              mode === 'signup' 
                ? 'bg-white text-[var(--ink)] shadow-sm' 
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            Create Account
          </button>
          <button
            id="tab-login-btn"
            type="button"
            onClick={() => { setMode('login'); setSignupStep(1); setAuthError(null); }}
            className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-all ${
              mode === 'login' 
                ? 'bg-white text-[var(--ink)] shadow-sm' 
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            Sign In
          </button>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-sm border border-[var(--line)] rounded-xl">
          {authError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-850 rounded-xl text-xs space-y-2.5">
              <div className="flex items-start gap-2">
                <Shield size={16} className="text-red-600 shrink-0 mt-0.5" />
                <span className="font-semibold text-red-900 leading-snug">{authError}</span>
              </div>

              {pendingLocalPayload && onStartLocalMode && (
                <div className="pt-2 border-t border-red-200/80">
                  <p className="text-[11px] text-gray-700 mb-2">
                    All your biometrics (Age {pendingLocalPayload.profile.age}, Height {pendingLocalPayload.profile.height}cm, Weight {pendingLocalPayload.profile.weight}kg, Body Fat {pendingLocalPayload.profile.bodyFat}%) are safely preserved. Launch Day 1 immediately:
                  </p>
                  <button
                    id="launch-local-vault-btn"
                    type="button"
                    onClick={() => onStartLocalMode(pendingLocalPayload.name, pendingLocalPayload.email, pendingLocalPayload.profile)}
                    className="w-full py-2.5 px-4 bg-[var(--ink)] text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <CheckCircle2 size={15} className="text-emerald-400" />
                    Launch Day 1 in Local Vault Mode
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Google Button & Quick Start */}
          {signupStep === 1 && (
            <div className="mb-6 space-y-3">
              <button
                id="google-signin-btn"
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-3 py-2.5 px-4 border border-[var(--line)] rounded-lg text-xs font-bold text-[var(--ink)] bg-white hover:bg-gray-50 transition-colors shadow-2xs"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
                Continue with Google
              </button>

              <button
                id="quick-start-local-btn"
                type="button"
                onClick={() => {
                  if (!name.trim()) setName('Athlete');
                  setSignupStep(2);
                  setAuthError(null);
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 border border-dashed border-gray-300 rounded-lg text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] hover:bg-gray-50 transition-colors"
              >
                <Activity size={14} className="text-amber-500" />
                Quick Start: Local Vault Mode (Instant Access)
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-widest text-[var(--ink-muted)]">
                  <span className="bg-white px-3 font-semibold">Or use email</span>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleNextStepOrSubmit} className="space-y-4">
            {mode === 'signup' && signupStep === 1 && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink)] mb-1.5">
                  Full Name
                </label>
                <div className="relative rounded-md shadow-2xs">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <UserIcon size={16} />
                  </div>
                  <input
                    id="signup-name-input"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="block w-full pl-9 pr-3 py-2 text-sm border border-[var(--line)] rounded-lg focus:ring-1 focus:ring-[var(--ink)] focus:border-[var(--ink)] bg-white"
                  />
                </div>
              </div>
            )}

            {signupStep === 1 ? (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink)] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative rounded-md shadow-2xs">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <Mail size={16} />
                    </div>
                    <input
                      id="auth-email-input"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="champion@example.com"
                      className="block w-full pl-9 pr-3 py-2 text-sm border border-[var(--line)] rounded-lg focus:ring-1 focus:ring-[var(--ink)] focus:border-[var(--ink)] bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink)] mb-1.5">
                    Password
                  </label>
                  <div className="relative rounded-md shadow-2xs">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <Lock size={16} />
                    </div>
                    <input
                      id="auth-password-input"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="block w-full pl-9 pr-3 py-2 text-sm border border-[var(--line)] rounded-lg focus:ring-1 focus:ring-[var(--ink)] focus:border-[var(--ink)] bg-white"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    id="auth-submit-btn"
                    type="submit"
                    disabled={submitting}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[var(--ink)] text-white text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-gray-800 transition-colors shadow-sm disabled:opacity-50"
                  >
                    {submitting ? (
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : mode === 'login' ? (
                      'Sign In & Enter'
                    ) : (
                      <>
                        Continue to Biometrics Profile
                        <ArrowRight size={14} />
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              /* SIGNUP STEP 2: BIOMETRIC PROTOCOL SETUP */
              <div className="space-y-4">
                <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-lg flex items-start gap-3">
                  <Activity size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                      Account Biometrics Baseline
                    </h2>
                    <p className="text-[11px] text-amber-800 leading-tight mt-0.5">
                      Your age, height, weight, and body fat are stored privately on your personal account to track physical transformation across the 75 days.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                      Age (Years)
                    </label>
                    <input
                      id="signup-age-input"
                      type="number"
                      min={12}
                      max={120}
                      required
                      value={age}
                      onChange={(e) => setAge(e.target.value === '' ? '' : parseInt(e.target.value))}
                      className="block w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white focus:ring-1 focus:ring-[var(--ink)]"
                      placeholder="25"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                      Gender / Category
                    </label>
                    <select
                      id="signup-gender-select"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as any)}
                      className="block w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white focus:ring-1 focus:ring-[var(--ink)]"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                      Height (cm)
                    </label>
                    <input
                      id="signup-height-input"
                      type="number"
                      min={80}
                      max={260}
                      required
                      value={height}
                      onChange={(e) => setHeight(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className="block w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white focus:ring-1 focus:ring-[var(--ink)]"
                      placeholder="178"
                    />
                    <span className="text-[10px] text-gray-400 mt-0.5 block">
                      {height ? `${(Number(height) / 30.48).toFixed(1)} ft` : ''}
                    </span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                      Weight (kg)
                    </label>
                    <input
                      id="signup-weight-input"
                      type="number"
                      step="0.1"
                      min={30}
                      max={350}
                      required
                      value={weight}
                      onChange={(e) => setWeight(e.target.value === '' ? '' : parseFloat(e.target.value))}
                      className="block w-full px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white focus:ring-1 focus:ring-[var(--ink)]"
                      placeholder="76.5"
                    />
                    <span className="text-[10px] text-gray-400 mt-0.5 block">
                      {weight ? `${(Number(weight) * 2.20462).toFixed(1)} lbs` : ''}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink)]">
                      Body Fat % (Estimate)
                    </label>
                    <span className="text-xs font-mono font-bold text-[var(--accent)]">
                      {bodyFat}%
                    </span>
                  </div>
                  <input
                    id="signup-bodyfat-slider"
                    type="range"
                    min="5"
                    max="50"
                    step="0.5"
                    value={bodyFat || 18}
                    onChange={(e) => setBodyFat(parseFloat(e.target.value))}
                    className="w-full accent-[var(--ink)] cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-[var(--ink-muted)] mt-1 font-mono">
                    <span>8-12% (Athletic)</span>
                    <span>14-19% (Lean/Fit)</span>
                    <span>20-25% (Avg)</span>
                    <span>26%+</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink)] mb-1">
                    Daily Water Goal (Liters)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      id="signup-water-input"
                      type="number"
                      step="0.1"
                      min={2}
                      max={8}
                      value={targetWater}
                      onChange={(e) => setTargetWater(parseFloat(e.target.value) || 4.0)}
                      className="w-28 px-3 py-2 text-sm border border-[var(--line)] rounded-lg bg-white font-mono font-bold"
                    />
                    <span className="text-xs text-[var(--ink-muted)]">
                      Standard 75 Hard requirement is 1 gallon (~3.8 - 4.0 L)
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setSignupStep(1)}
                    className="w-1/3 py-2.5 px-3 border border-[var(--line)] rounded-lg text-xs font-bold text-[var(--ink)] hover:bg-gray-50"
                  >
                    Back
                  </button>
                  <button
                    id="signup-complete-btn"
                    type="submit"
                    disabled={submitting}
                    className="w-2/3 flex items-center justify-center gap-2 py-2.5 px-4 bg-[var(--ink)] text-white text-xs font-bold uppercase tracking-widest rounded-lg hover:bg-gray-800 transition-colors shadow-sm disabled:opacity-50"
                  >
                    {submitting ? (
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        Lock In & Start Day 1
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="mt-6 pt-4 border-t border-gray-100 text-center">
            <p className="text-[11px] text-[var(--ink-muted)] flex items-center justify-center gap-1.5">
              <Shield size={13} className="text-emerald-600" />
              Private & zero-leak: Your records are accessible exclusively by your login.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
