import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Gem, AlertTriangle } from 'lucide-react';
import { useAuth, useToast } from '../../app/providers';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

type AuthMode = 'login' | 'register' | 'reset';

export function AuthPage() {
  const { session, signIn, signUp, resetPassword } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (session) {
    return <Navigate to="/ideas" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isSupabaseConfigured) {
      setFormError('Supabase environment variables are not configured yet. See .env.example.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password);
        if (error) setFormError(error);
      } else if (mode === 'register') {
        if (password.length < 8) {
          setFormError('Password must be at least 8 characters.');
          return;
        }
        const { error, needsEmailConfirmation } = await signUp(
          email.trim(),
          password,
          displayName.trim() || undefined
        );
        if (error) {
          setFormError(error);
        } else if (needsEmailConfirmation) {
          showToast('Check your email to confirm your account before signing in.', 'info');
          setMode('login');
        } else {
          showToast('Welcome to IdeaMine.', 'success');
        }
      } else {
        const { error } = await resetPassword(email.trim());
        if (error) {
          setFormError(error);
        } else {
          showToast('Password reset email sent if an account exists.', 'success');
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Gem className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            IdeaMine
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Your private vault for ideas, gems, and evolving thoughts.
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Supabase not configured</p>
              <p className="mt-0.5 opacity-90">
                Copy <code className="font-mono">.env.example</code> to{' '}
                <code className="font-mono">.env</code> and add your{' '}
                <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.
              </p>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xs">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {mode === 'login' && 'Sign in to your vault'}
            {mode === 'register' && 'Create your private vault'}
            {mode === 'reset' && 'Reset your password'}
          </h2>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            {mode === 'register' && (
              <Input
                label="Display name (optional)"
                type="text"
                placeholder="Your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoComplete="name"
              />
            )}

            <Input
              label="Email"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />

            {mode !== 'reset' && (
              <Input
                label="Password"
                type="password"
                required
                placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              />
            )}

            {formError && (
              <p className="rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                {formError}
              </p>
            )}

            <Button type="submit" size="lg" loading={submitting} className="w-full mt-1">
              {mode === 'login' && 'Sign in'}
              {mode === 'register' && 'Create account'}
              {mode === 'reset' && 'Send reset link'}
            </Button>
          </form>

          <div className="mt-5 flex flex-col gap-2 border-t border-zinc-100 dark:border-zinc-800 pt-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
            {mode === 'login' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setMode('reset');
                  }}
                  className="hover:text-zinc-900 dark:hover:text-zinc-200 cursor-pointer"
                >
                  Forgot your password?
                </button>
                <p>
                  No account yet?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setMode('register');
                    }}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Create one
                  </button>
                </p>
              </>
            )}

            {mode !== 'login' && (
              <p>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setMode('login');
                  }}
                  className="font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
