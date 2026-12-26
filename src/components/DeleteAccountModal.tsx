import React, { useState } from 'react';
import { Trash2, X, AlertTriangle, Lock } from 'lucide-react';

interface DeleteAccountModalProps {
  isPasswordProvider: boolean;
  userEmail: string;
  onConfirmDelete: (password?: string) => Promise<void>;
  onClose: () => void;
}

export default function DeleteAccountModal({
  isPasswordProvider,
  userEmail,
  onConfirmDelete,
  onClose
}: DeleteAccountModalProps) {
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = confirmText.trim().toUpperCase() === 'DELETE' && (!isPasswordProvider || password.length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setDeleting(true);
    try {
      await onConfirmDelete(isPasswordProvider ? password : undefined);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setError('Incorrect password. Please try again to confirm deletion.');
      } else if (code === 'auth/popup-closed-by-user') {
        setError('Google confirmation was cancelled. Your account was not deleted.');
      } else {
        setError(err?.message || 'Unable to delete account right now. Please try again.');
      }
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => !deleting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Delete account permanently"
    >
      <div
        className="surface-card max-w-md w-full p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Delete account permanently</h2>
              <p className="text-xs text-[var(--ink-subtle)] break-all">{userEmail}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            aria-label="Close delete account dialog"
            className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
          This permanently removes your 75 Hard progress, biometrics history, daily logs, and login credentials. This
          action cannot be undone.
        </p>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isPasswordProvider && (
            <div className="space-y-1.5">
              <label htmlFor="delete-password-input" className="block text-xs font-semibold text-[var(--ink)]">
                Confirm your password
              </label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-subtle)] pointer-events-none" />
                <input
                  id="delete-password-input"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="field-input pl-9"
                />
              </div>
            </div>
          )}

          {!isPasswordProvider && (
            <p className="text-xs text-[var(--ink-muted)] bg-[var(--surface-muted)] p-3 rounded-lg">
              You will be asked to confirm your identity with Google before your data is erased.
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="delete-confirm-input" className="block text-xs font-semibold text-[var(--ink)]">
              Type <span className="font-mono">DELETE</span> to confirm
            </label>
            <input
              id="delete-confirm-input"
              type="text"
              autoComplete="off"
              required
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              className="field-input font-mono"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" disabled={deleting} onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              id="confirm-delete-account-btn"
              type="submit"
              disabled={!canSubmit || deleting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Trash2 size={14} />
              {deleting ? 'Deleting...' : 'Delete permanently'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
