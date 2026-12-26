import React from 'react';
import { AlertTriangle, RotateCcw, LogOut } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onResetSession?: () => void;
}

export default class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'An unexpected error occurred while loading your data.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message);
        if (parsed?.error) {
          if (String(parsed.error).toLowerCase().includes('permission')) {
            readable = 'Access to your account record was denied. Please verify your email address or sign in again.';
          } else {
            readable = String(parsed.error);
          }
        }
      } catch {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center p-6">
          <div className="surface-card max-w-md w-full p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold tracking-tight">Something went wrong</h1>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                {this.state.message}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="btn-primary"
              >
                <RotateCcw size={15} />
                Reload App
              </button>
              {this.props.onResetSession && (
                <button
                  type="button"
                  onClick={() => {
                    this.props.onResetSession?.();
                    this.setState({ hasError: false, message: '' });
                  }}
                  className="btn-secondary"
                >
                  <LogOut size={15} />
                  Sign Out
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
