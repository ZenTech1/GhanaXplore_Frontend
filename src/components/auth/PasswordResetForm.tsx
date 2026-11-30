'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLocaleHref } from '@/components/home/useLocaleHref';
import { authApi } from '@/lib/api/auth';
import { getApiErrorMessage } from '@/lib/api/client';

type Step = 'request' | 'verify' | 'reset' | 'done';

function isValidPassword(password: string) {
  return password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password);
}

export function PasswordResetForm({ initialEmail = '' }: { initialEmail?: string }) {
  const href = useLocaleHref();
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState<Step>('request');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const requestCode = async () => {
    if (!email.trim()) {
      setError('Enter the email address for your account.');
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await authApi.requestPasswordReset(email.trim());
      setNotice(`${response.message} If an account matches, a six-character reset code will arrive by email.`);
      setStep('verify');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'We could not request a reset code. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!/^[a-zA-Z0-9]{6}$/.test(code.trim())) {
      setError('Enter the six-character code from your email.');
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await authApi.verifyPasswordResetCode(email.trim(), code.trim());
      setResetToken(response.token);
      setNotice(response.message);
      setStep('reset');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'That reset code could not be verified.'));
    } finally {
      setBusy(false);
    }
  };

  const updatePassword = async () => {
    if (!isValidPassword(password)) {
      setError('Use at least 8 characters with uppercase, lowercase, and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    if (!resetToken) {
      setError('Your reset session has expired. Request a new reset code.');
      setStep('request');
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await authApi.resetPassword(resetToken, password);
      setNotice(response.message);
      setResetToken('');
      setPassword('');
      setConfirmPassword('');
      setStep('done');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Your password could not be reset.'));
    } finally {
      setBusy(false);
    }
  };

  const changeStep = (next: Step) => {
    setError(null);
    setNotice(null);
    setStep(next);
  };

  return (
    <div className="w-full max-w-[420px]">
      <p className="eyebrow text-primary">Account recovery</p>
      <h1 className="mt-4 font-display text-[32px] font-medium leading-[1.1] tracking-tight text-on-surface sm:text-[38px]">
        {step === 'done' ? 'You’re back in control.' : 'Reset your password.'}
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-on-surface-variant">
        {step === 'request' && 'We’ll email a short-lived reset code if an account matches that address.'}
        {step === 'verify' && `Enter the six-character code sent to ${email}.`}
        {step === 'reset' && 'Choose a new password you have not used for this account.'}
        {step === 'done' && 'Your password has been changed. Sign in with your new password to continue.'}
      </p>

      <form
        className="mt-8 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (step === 'request') void requestCode();
          else if (step === 'verify') void verifyCode();
          else if (step === 'reset') void updatePassword();
        }}
      >
        {step === 'request' && (
          <>
            <label htmlFor="reset-email" className="block text-[13px] font-medium text-on-surface">
              Email address
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-[15px] text-on-surface outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </label>
            <button type="submit" disabled={busy} className="press flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-primary disabled:cursor-wait disabled:opacity-70">
              {busy ? 'Sending code…' : 'Send reset code'}
            </button>
          </>
        )}

        {step === 'verify' && (
          <>
            <label htmlFor="reset-code" className="block text-[13px] font-medium text-on-surface">
              Six-character code
              <input
                id="reset-code"
                type="text"
                autoComplete="one-time-code"
                inputMode="text"
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6))}
                className="mt-2 h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 font-mono text-[18px] tracking-[0.3em] text-on-surface outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </label>
            <button type="submit" disabled={busy} className="press flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-primary disabled:cursor-wait disabled:opacity-70">
              {busy ? 'Checking code…' : 'Verify code'}
            </button>
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <button type="button" onClick={() => changeStep('request')} className="font-medium text-on-surface-variant underline underline-offset-2">Change email</button>
              <button type="button" onClick={requestCode} disabled={busy} className="font-medium text-primary underline underline-offset-2 disabled:opacity-60">Send another code</button>
            </div>
          </>
        )}

        {step === 'reset' && (
          <>
            <label htmlFor="new-password" className="block text-[13px] font-medium text-on-surface">
              New password
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-[15px] text-on-surface outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </label>
            <label htmlFor="confirm-password" className="block text-[13px] font-medium text-on-surface">
              Confirm new password
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-[15px] text-on-surface outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </label>
            <p className="text-[12px] text-on-surface-variant">At least 8 characters, including uppercase, lowercase, and a number.</p>
            <button type="submit" disabled={busy} className="press flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-primary disabled:cursor-wait disabled:opacity-70">
              {busy ? 'Updating password…' : 'Update password'}
            </button>
          </>
        )}

        {step === 'done' && (
          <Link href={href('/login')} className="press flex w-full items-center justify-center rounded-full bg-primary px-5 py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-ink">
            Back to sign in
          </Link>
        )}

        {error && <p role="alert" className="rounded-xl border border-error/25 bg-error/[0.04] px-4 py-3 text-[13px] text-error">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-outline-variant/70 bg-surface-container-low px-4 py-3 text-[13px] text-on-surface">{notice}</p>}
        {step !== 'done' && (
          <p className="text-center text-[13px] text-on-surface-variant">
            Remembered it? <Link href={href('/login')} className="font-medium text-primary underline underline-offset-2">Back to sign in</Link>
          </p>
        )}
      </form>
    </div>
  );
}
