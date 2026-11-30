'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useLocaleHref } from '@/components/home/useLocaleHref';
import { authApi } from '@/lib/api/auth';
import { getApiErrorMessage } from '@/lib/api/client';

export function EmailVerificationForm({ token = '' }: { token?: string }) {
  const href = useLocaleHref();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const verificationStarted = useRef(false);

  const verify = useCallback(async () => {
    if (!token) {
      setError('The verification link is missing its token. Request a new email below.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await authApi.verifyEmail(token);
      setNotice(response.message);
      setVerified(true);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'This verification link could not be used. Request a new one and try again.'));
    } finally {
      setBusy(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token || verificationStarted.current) return;
    verificationStarted.current = true;
    void verify();
  }, [token, verify]);

  const resend = async () => {
    if (!email.trim()) {
      setError('Enter the email address you used to register.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await authApi.resendEmailVerification(email.trim());
      setNotice(response.message);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'We could not resend the verification email.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-[420px]">
      <p className="eyebrow text-primary">Email verification</p>
      <h1 className="mt-4 font-display text-[32px] font-medium leading-[1.1] tracking-tight text-on-surface sm:text-[38px]">
        {verified ? 'You’re verified.' : 'Confirm your email.'}
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-on-surface-variant">
        {verified
          ? 'Your email address is confirmed. You can now sign in and continue your GhanaXplore journey.'
          : token
            ? 'Use the secure link from your registration email to confirm this account.'
            : 'Open the verification link in your email, or request a fresh link below.'}
      </p>

      <div className="mt-8 space-y-5">
        {!verified && token && (
          <button type="button" onClick={verify} disabled={busy} className="press flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-primary disabled:cursor-wait disabled:opacity-70">
            {busy ? 'Verifying…' : 'Verify email address'}
          </button>
        )}
        {!verified && (
          <>
            <div className="border-t border-outline-variant/60 pt-5">
              <label htmlFor="verification-email" className="block text-[13px] font-medium text-on-surface">
                Resend link to email
                <input
                  id="verification-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-[15px] text-on-surface outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </label>
              <button type="button" onClick={resend} disabled={busy} className="mt-4 flex w-full items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest px-5 py-3 text-[14px] font-medium text-on-surface transition-colors hover:border-primary/40 disabled:cursor-wait disabled:opacity-70">
                {busy ? 'Sending…' : 'Send verification link'}
              </button>
            </div>
          </>
        )}

        {error && <p role="alert" className="rounded-xl border border-error/25 bg-error/[0.04] px-4 py-3 text-[13px] text-error">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-outline-variant/70 bg-surface-container-low px-4 py-3 text-[13px] text-on-surface">{notice}</p>}
        <p className="text-center text-[13px] text-on-surface-variant">
          <Link href={href('/login')} className="font-medium text-primary underline underline-offset-2">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
