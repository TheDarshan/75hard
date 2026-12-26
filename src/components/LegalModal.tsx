import React, { useEffect } from 'react';
import { X, Shield, FileText } from 'lucide-react';

export type LegalDocumentType = 'privacy' | 'terms';

interface LegalModalProps {
  docType: LegalDocumentType;
  onClose: () => void;
}

export default function LegalModal({ docType, onClose }: LegalModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const isPrivacy = docType === 'privacy';
  const effectiveDate = 'December 26, 2026';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
    >
      <div
        className="surface-card max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
          <div className="flex items-center gap-2.5">
            {isPrivacy ? (
              <Shield size={18} className="text-[var(--success)]" />
            ) : (
              <FileText size={18} className="text-[var(--accent)]" />
            )}
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">
                {isPrivacy ? 'Privacy Policy' : 'Terms of Service'}
              </h2>
              <p className="text-xs text-[var(--ink-subtle)]">Effective {effectiveDate}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal dialog"
            className="p-2 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm text-[var(--ink-muted)] leading-relaxed">
          {isPrivacy ? (
            <>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">1. Information We Collect</h3>
                <p>
                  When you create a 75 Hard Tracker account, we collect your name, email address, and authentication
                  identifier via Google Firebase Authentication, along with the baseline metrics and daily logs you
                  choose to enter (age, height, weight, estimated body fat percentage, hydration, workouts, diet notes,
                  reading notes, timezone, and unit preference).
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">2. How Your Data Is Stored &amp; Isolated</h3>
                <p>
                  All account data is transmitted over TLS and stored in Google Cloud Firestore scoped strictly to your
                  verified user ID. Firestore security rules block other users from reading, listing, modifying, or
                  deleting your records. We do not sell, rent, or share your personal metrics with advertisers or data
                  brokers.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">3. Local Browser Storage</h3>
                <p>
                  We use browser local storage solely for lightweight interface preferences (your Light/Dark theme
                  choice and daily reminder scheduling flags). Health metrics and protocol history are stored in your
                  cloud account.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">4. Your Rights: Export &amp; Permanent Deletion</h3>
                <p>
                  At any time inside <strong>Settings</strong>, you may download a JSON copy of all data stored for your
                  account or permanently delete your account. Account deletion removes both your Cloud Firestore record
                  and your Firebase Authentication credentials immediately after identity confirmation.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">5. Minimum Age</h3>
                <p>
                  This service is intended for users aged 13 and older (or the minimum digital consent age in your
                  country). Please do not create an account if you do not meet this requirement.
                </p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">1. Acceptance of Terms</h3>
                <p>
                  By creating an account or using 75 Hard Tracker, you agree to these Terms of Service and our Privacy
                  Policy. If you do not agree, please discontinue use of the application.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">2. Health &amp; Fitness Disclaimer</h3>
                <p>
                  75 Hard Tracker is a self-tracking tool and does <strong>not</strong> provide medical, nutritional, or
                  fitness advice. Completing two 45-minute workouts daily, following a strict diet, and consuming large
                  quantities of water carry physical risks. Consult a qualified physician before beginning any intensive
                  exercise or hydration program, and stop immediately if you feel unwell.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">3. Account Responsibility</h3>
                <p>
                  You are responsible for maintaining the confidentiality of your sign-in credentials, verifying your
                  email address, and ensuring the accuracy of information you log. Never share your password with
                  others.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">4. Acceptable Use</h3>
                <p>
                  You agree not to abuse, probe, scrape, reverse engineer, or interfere with the availability or
                  security of the application or its underlying Firebase infrastructure.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-[var(--ink)]">5. Service Availability &amp; Liability</h3>
                <p>
                  The app is provided on an &ldquo;as is&rdquo; basis without warranties of uninterrupted availability.
                  We recommend periodically exporting your logs from Settings. To the maximum extent permitted by law,
                  we are not liable for injuries, data loss, or indirect damages arising from your use of the app.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[var(--line)] flex justify-end">
          <button type="button" onClick={onClose} className="btn-primary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
