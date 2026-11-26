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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7f4ee] dark:bg-[#161513] px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#efe9df] dark:bg-[#262421] text-[#b45309] dark:text-[#d97706]">
            <Gem className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <h1 className="font-editorial text-2xl font-medium tracking-tight text-[#1f1b16] dark:text-[#efe9de]">
            IdeaMine
          </h1>
          <p className="mt-1 text-sm text-[#5e554a] dark:text-[#aaa398]">
            A private vault for ideas, gems, and evolving thoughts
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mb-4 flex items-start gap-2.5 rounded-[12px] border border-[#b45309]/25 bg-[#b45309]/8 p-3.5 text-xs text-[#92400e] dark:text-[#fbbf24]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="font-medium">Supabase not configured</p>
              <p className="mt-0.5 opacity-90">
                Copy <code className="font-mono-meta">.env.example</code> to{' '}
                <code className="font-mono-meta">.env</code> and add your{' '}
                <code className="font-mono-meta">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono-meta">VITE_SUPABASE_ANON_KEY</code>.
              </p>
            </div>
          </div>
        )}

        <div className="rounded-[16px] border border-[rgba(31,27,22,0.09)] dark:border-[rgba(239,233,222,0.09)] bg-[#fdfbf7] dark:bg-[#1c1a18] p-6 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <h2 className="font-editorial text-lg font-medium text-[#1f1b16] dark:text-[#efe9de]">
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
              <p className="rounded-lg bg-[#dc2626]/10 px-3 py-2 text-xs text-[#dc2626] dark:text-[#e5484d]">
                {formError}
              </p>
            )}

            <Button type="submit" size="lg" loading={submitting} className="w-full mt-1">
              {mode === 'login' && 'Sign in'}
              {mode === 'register' && 'Create account'}
              {mode === 'reset' && 'Send reset link'}
            </Button>
          </form>

          <div className="mt-5 flex flex-col gap-2 border-t border-[rgba(31,27,22,0.08)] dark:border-[rgba(239,233,222,0.08)] pt-4 text-center text-xs text-[#7b7266] dark:text-[#8a847a]">
            {mode === 'login' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setMode('reset');
                  }}
                  className="hover:text-[#1f1b16] dark:hover:text-[#efe9de] cursor-pointer"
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
                    className="font-medium text-[#b45309] dark:text-[#d97706] hover:underline cursor-pointer"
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
                  className="font-medium text-[#b45309] dark:text-[#d97706] hover:underline cursor-pointer"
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
