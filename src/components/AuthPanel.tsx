import React, { useState } from 'react';
import { useAppState } from '../hooks/useAppState';
import { supabase } from '../lib/supabaseClient';
import { Button, Icon } from './ui';

export function AuthPanel({
  reason,
  onSuccess,
  mode: initialMode = 'signin',
}: {
  reason?: string | null;
  onSuccess?: () => void;
  mode?: 'signin' | 'signup' | 'upgrade';
}) {
  const {
    lang,
    isDemoMode,
    isGuest,
    signInAsGuest,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    upgradeGuestWithEmail,
    upgradeGuestWithGoogle,
    showToast,
  } = useAppState();

  const [tab, setTab] = useState<'signin' | 'signup' | 'forgot'>(
    initialMode === 'signup' || initialMode === 'upgrade' ? 'signup' : 'signin'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGuest = async () => {
    setErrorMsg(null);
    setBusy('guest');
    try {
      await signInAsGuest();
      onSuccess?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to continue as guest.');
    } finally {
      setBusy(null);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setBusy('google');
    try {
      if (isDemoMode) {
        await signInWithGoogle();
        setBusy(null);
        return;
      }
      if (isGuest) {
        await upgradeGuestWithGoogle();
      } else {
        await signInWithGoogle();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
      setBusy(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (isDemoMode) {
      showToast(
        'Email accounts require Supabase setup. Tap "Continue as Guest" above to shop right away.',
        'info'
      );
      return;
    }

    setBusy('email');
    try {
      if (tab === 'forgot') {
        if (!supabase) throw new Error('Supabase is not configured yet.');
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw new Error(error.message);
        setInfoMsg('Password reset link sent! Please check your email inbox.');
      } else if (tab === 'signup') {
        if (isGuest) {
          await upgradeGuestWithEmail(email.trim(), password, fullName.trim());
          onSuccess?.();
        } else {
          const { needsConfirmation } = await signUpWithEmail(
            email.trim(),
            password,
            fullName.trim()
          );
          if (needsConfirmation) {
            setInfoMsg('Confirmation email sent! Please verify your email to sign in.');
          } else {
            onSuccess?.();
          }
        }
      } else {
        await signInWithEmail(email.trim(), password);
        onSuccess?.();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      {reason && (
        <div className="rounded-xl bg-cream px-4 py-3 text-xs sm:text-sm text-ink ghost-border flex items-start gap-2.5">
          <Icon name="shopping_basket" className="text-[18px] text-primary shrink-0 mt-0.5" />
          <span>{reason}</span>
        </div>
      )}

      {isGuest && (
        <div className="rounded-xl bg-secondary/15 border border-secondary/40 px-4 py-3 text-xs text-[#1F5032] flex items-start gap-2.5">
          <Icon name="verified_user" className="text-[18px] text-primary shrink-0 mt-0.5" />
          <span>
            {lang === 'bn'
              ? 'আপনি এখন অতিথি হিসেবে ব্রাউজ করছেন। আপনার ঝুড়ি ও অর্ডার স্থায়ীভাবে রাখতে ইমেইল বা গুগল যুক্ত করুন।'
              : 'You are currently browsing as a Guest. Create an account or link Google below to keep your basket, wishlist, and orders permanently.'}
          </span>
        </div>
      )}

      {isDemoMode && (
        <div className="rounded-xl bg-tertiary/15 border border-tertiary/40 px-4 py-3 text-xs text-ink flex items-start gap-2.5">
          <Icon name="science" className="text-[18px] text-[#7c4d00] shrink-0 mt-0.5" />
          <span>
            <strong>Demo Preview active:</strong> Continue as a <strong>Guest</strong> below to shop and test checkout immediately. Connect Supabase keys in Vercel or <code>.env.local</code> to enable Google &amp; Email login.
          </span>
        </div>
      )}

      {/* Primary Quick Actions: Guest & Google */}
      <div className="space-y-2.5">
        {!isGuest && (
          <div className="space-y-1.5">
            <Button
              variant="secondary"
              size="lg"
              className="w-full font-bold border-primary/25 hover:border-primary/40"
              disabled={busy !== null}
              loading={busy === 'guest'}
              onClick={handleGuest}
            >
              <Icon name="person_outline" className="text-[20px] text-primary" />
              {lang === 'bn' ? 'অতিথি হিসেবে কেনাকাটা চালিয়ে যান' : 'Continue as Guest'}
            </Button>
            <p className="text-[11px] text-center text-on-surface-variant">
              {lang === 'bn'
                ? 'অ্যাকাউন্ট ছাড়াই এক ক্লিকে ঝুড়ি ও চেকআউট ব্যবহার করুন।'
                : 'No password needed — browse, save your basket, and checkout instantly.'}
            </p>
          </div>
        )}

        <Button
          variant="outline"
          size="lg"
          className="w-full"
          disabled={isDemoMode || busy !== null}
          loading={busy === 'google'}
          onClick={handleGoogle}
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          {isGuest ? 'Link Google Account' : 'Continue with Google'}
        </Button>
      </div>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-primary/15" />
        <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
          {lang === 'bn' ? 'অথবা ইমেইল ব্যবহার করুন' : 'or use email'}
        </span>
        <div className="flex-grow border-t border-primary/15" />
      </div>

      {/* Mode Switch Tabs */}
      {tab !== 'forgot' && (
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-cream ghost-border">
          <button
            type="button"
            onClick={() => {
              setTab('signin');
              setErrorMsg(null);
            }}
            className={`py-2.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              tab === 'signin' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant hover:text-ink'
            }`}
          >
            {lang === 'bn' ? 'সাইন ইন' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setErrorMsg(null);
            }}
            className={`py-2.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              tab === 'signup' ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant hover:text-ink'
            }`}
          >
            {isGuest
              ? lang === 'bn'
                ? 'অ্যাকাউন্ট সংরক্ষণ করুন'
                : 'Upgrade Guest Account'
              : lang === 'bn'
              ? 'নতুন অ্যাকাউন্ট'
              : 'Create Account'}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-error/10 border border-error/25 px-3.5 py-2.5 text-xs font-medium text-error flex items-start gap-2">
          <Icon name="error_outline" className="text-[16px] shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div className="rounded-xl bg-secondary/20 border border-secondary/40 px-3.5 py-2.5 text-xs font-medium text-[#1F5032] flex items-start gap-2">
          <Icon name="check_circle" className="text-[16px] shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      {/* Email + Password Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {tab === 'signup' && (
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Full Name</label>
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Nusrat Jahan"
              className="w-full h-12 px-3.5 rounded-xl bg-white ghost-border text-sm focus:border-primary"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">Email Address</label>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full h-12 px-3.5 rounded-xl bg-white ghost-border text-sm focus:border-primary"
          />
        </div>

        {tab !== 'forgot' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-ink">Password</label>
              {tab === 'signin' && (
                <button
                  type="button"
                  onClick={() => {
                    setTab('forgot');
                    setErrorMsg(null);
                  }}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full h-12 pl-3.5 pr-11 rounded-xl bg-white ghost-border text-sm focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-cream flex items-center justify-center text-on-surface-variant cursor-pointer"
              >
                <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-[18px]" />
              </button>
            </div>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isDemoMode || busy !== null}
          loading={busy === 'email'}
        >
          {tab === 'forgot'
            ? 'Send Password Reset Link'
            : tab === 'signup'
            ? isGuest
              ? 'Save Guest Account'
              : 'Create Account'
            : 'Sign In with Email'}
        </Button>

        {tab === 'forgot' && (
          <button
            type="button"
            onClick={() => setTab('signin')}
            className="w-full text-center text-xs font-semibold text-primary hover:underline py-1 cursor-pointer"
          >
            Back to Sign In
          </button>
        )}
      </form>
    </div>
  );
}
