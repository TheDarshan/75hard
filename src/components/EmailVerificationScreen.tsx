import React, { useState, useEffect } from 'react';
import { sendEmailVerification, User as FirebaseUser } from 'firebase/auth';
import { MailCheck, RefreshCw, LogOut, Send } from 'lucide-react';

interface EmailVerificationScreenProps {
  user: FirebaseUser;
  onVerified: () => Promise<void>;
  onSignOut: () => void;
  setToast: (toast: { message: string; type: 'success' | 'error' } | null) => void;
}

export default function EmailVerificationScreen({
  user,
  onVerified,
  onSignOut,
  setToast
}: EmailVerificationScreenProps) {
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [inlineMsg, setInlineMsg] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleCheckVerified = async () => {
    setChecking(true);
    setInlineMsg(null);
    try {
      await user.reload();
      if (user.emailVerified) {
        // Force ID token refresh so Firestore security rules immediately see email_verified: true
        await user.getIdToken(true);
        setToast({ message: 'Email verified. Welcome to 75 Hard Tracker.', type: 'success' });
        await onVerified();
      } else {
        setInlineMsg('Your email is not verified yet. Please click the link we sent to your inbox, then check again.');
      }
    } catch (err: any) {
      setInlineMsg(err?.message || 'Could not check verification status. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setSending(true);
    setInlineMsg(null);
    try {
      await sendEmailVerification(user);
      setCooldown(60);
      setToast({ message: `Verification link sent to ${user.email}.`, type: 'success' });
    } catch (err: any) {
      const msg = err?.code === 'auth/too-many-requests'
        ? 'Too many emails sent recently. Please wait a minute and check your spam folder.'
        : err?.message || 'Failed to resend verification email.';
      setInlineMsg(msg);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center p-4">
      <div className="surface-card max-w-md w-full p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[var(--accent)] flex items-center justify-center mx-auto">
            <MailCheck size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Verify your email</h1>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            To protect your private biometric records, please confirm your email address before continuing. We sent a
            verification link to{' '}
            <strong className="text-[var(--ink)] font-semibold break-all">{user.email}</strong>.
          </p>
        </div>

        {inlineMsg && (
          <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-xs font-medium text-amber-900 dark:text-amber-200">
            {inlineMsg}
          </div>
        )}

        <div className="space-y-2.5">
          <button
            id="verify-refresh-btn"
            type="button"
            disabled={checking}
            onClick={handleCheckVerified}
            className="btn-primary w-full py-3"
          >
            <RefreshCw size={15} className={checking ? 'animate-spin' : ''} />
            {checking ? 'Checking status...' : "I've verified — Continue"}
          </button>

          <button
            id="verify-resend-btn"
            type="button"
            disabled={sending || cooldown > 0}
            onClick={handleResend}
            className="btn-secondary w-full py-2.5"
          >
            <Send size={14} />
            {cooldown > 0 ? `Resend link in ${cooldown}s` : sending ? 'Sending...' : 'Resend verification email'}
          </button>
        </div>

        <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between text-xs text-[var(--ink-subtle)]">
          <span>Check your spam folder if missing.</span>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1 font-semibold text-[var(--ink-muted)] hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
          >
            <LogOut size={13} />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
