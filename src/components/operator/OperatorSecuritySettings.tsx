'use client';

import Link from 'next/link';
import { type FormEvent, useMemo, useState } from 'react';
import { authApi } from '@/lib/api/auth';
import { getApiErrorMessage } from '@/lib/api/client';
import { getAccessToken } from '@/lib/auth/session';
import {
  Field,
  Icon,
  SettingsSection,
  SettingsShell,
  StatusPill,
  ToastViewport,
  Toggle,
  inputClass,
  primaryButton,
  useToasts,
} from './settings/SettingsKit';

interface LoginSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  browser: string;
  icon: string;
  current: boolean;
}

const initialSessions: LoginSession[] = [
  {
    id: 'current',
    device: 'This device',
    location: 'Accra, Ghana',
    lastActive: 'Active now',
    browser: 'Current browser',
    icon: 'laptop_mac',
    current: true,
  },
  {
    id: 'mobile',
    device: 'iPhone',
    location: 'Kumasi, Ghana',
    lastActive: '2 hours ago',
    browser: 'Safari on iOS',
    icon: 'smartphone',
    current: false,
  },
  {
    id: 'desktop',
    device: 'Windows desktop',
    location: 'London, UK',
    lastActive: 'Yesterday, 14:30',
    browser: 'Edge on Windows',
    icon: 'desktop_windows',
    current: false,
  },
];

const passwordFields = [
  { id: 'current-password', name: 'currentPassword', label: 'Current password', placeholder: 'Enter current password', autoComplete: 'current-password' },
  { id: 'new-password', name: 'newPassword', label: 'New password', placeholder: 'At least 12 characters', autoComplete: 'new-password' },
  { id: 'confirm-password', name: 'confirmPassword', label: 'Confirm new password', placeholder: 'Re-enter new password', autoComplete: 'new-password' },
] as const;

const passwordRules = [
  { label: '12 or more characters', test: (value: string) => value.length >= 12 },
  { label: 'Upper and lower case', test: (value: string) => /[a-z]/.test(value) && /[A-Z]/.test(value) },
  { label: 'At least one number', test: (value: string) => /\d/.test(value) },
  { label: 'A symbol such as ! or #', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
];

function passwordStrength(password: string) {
  if (!password) return 0;
  return passwordRules.filter((rule) => rule.test(password)).length;
}

function strengthDescription(strength: number) {
  if (!strength) return { label: 'Not set', color: 'text-on-surface-variant', bar: 'bg-outline-variant' };
  if (strength === 1) return { label: 'Weak', color: 'text-error', bar: 'bg-error' };
  if (strength === 2) return { label: 'Fair', color: 'text-sunset', bar: 'bg-sunset' };
  if (strength === 3) return { label: 'Good', color: 'text-gold-deep', bar: 'bg-gold' };
  return { label: 'Strong', color: 'text-primary', bar: 'bg-primary' };
}

/** Decorative, deterministic QR-like pattern for the 2FA setup preview. */
function FauxQr() {
  const size = 21;
  const cells = useMemo(() => {
    const out: Array<[number, number]> = [];
    const inFinder = (x: number, y: number) =>
      (x < 8 && y < 8) || (x > size - 9 && y < 8) || (x < 8 && y > size - 9);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (inFinder(x, y)) continue;
        if ((x * 7 + y * 13 + x * y * 3) % 5 < 2) out.push([x, y]);
      }
    }
    return out;
  }, []);
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill="currentColor" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="white" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="currentColor" />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${size + 2} ${size + 2}`} className="h-full w-full text-ink" role="img" aria-label="Sample QR code for an authenticator app">
      <rect x={-1} y={-1} width={size + 2} height={size + 2} fill="white" />
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />
      ))}
      {finder(0, 0)}
      {finder(size - 7, 0)}
      {finder(0, size - 7)}
    </svg>
  );
}

export function OperatorSecuritySettings() {
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [sessions, setSessions] = useState(initialSessions);
  const [leaving, setLeaving] = useState<string[]>([]);
  const [newPassword, setNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [setupCode, setSetupCode] = useState('');
  const { toasts, notify, dismiss } = useToasts();

  const strength = passwordStrength(newPassword);
  const strengthInfo = strengthDescription(strength);
  const otherSessions = sessions.filter((session) => !session.current);

  function togglePasswordVisibility(id: string) {
    setShowPasswords((current) => ({ ...current, [id]: !current[id] }));
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const currentPassword = formData.get('currentPassword');
    const nextPassword = formData.get('newPassword');
    const confirmPassword = formData.get('confirmPassword');

    if (
      typeof currentPassword !== 'string' ||
      typeof nextPassword !== 'string' ||
      typeof confirmPassword !== 'string' ||
      !currentPassword ||
      nextPassword.length < 12 ||
      nextPassword !== confirmPassword
    ) {
      notify(
        nextPassword !== confirmPassword
          ? 'The new password and confirmation do not match.'
          : 'Enter your current password and a new password with at least 12 characters.',
        'error',
      );
      return;
    }

    const token = getAccessToken();
    if (!token) {
      notify('Sign in to update your password.', 'info');
      return;
    }

    try {
      const response = await authApi.changePassword(token, currentPassword, nextPassword);
      form.reset();
      setNewPassword('');
      notify(response.message || 'Password changed successfully.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Could not update password.'), 'error');
    }
  }

  function animateOut(ids: string[], after: () => void) {
    setLeaving((current) => [...current, ...ids]);
    window.setTimeout(() => {
      after();
      setLeaving((current) => current.filter((id) => !ids.includes(id)));
    }, 320);
  }

  function removeSession(id: string) {
    animateOut([id], () => setSessions((current) => current.filter((session) => session.id !== id)));
    notify('Session removed from this demo only. No account session was revoked.', 'info');
  }

  function removeOtherSessions() {
    animateOut(
      otherSessions.map((session) => session.id),
      () => setSessions((current) => current.filter((session) => session.current)),
    );
    notify('Other sessions were removed from this demo only. No account sessions were revoked.', 'info');
  }

  function toggleTwoFactor() {
    setTwoFactorEnabled((enabled) => !enabled);
    setSetupCode('');
    notify('Two-factor authentication is not connected to an authentication service. This change is demo-only.', 'info');
  }

  return (
    <SettingsShell
      section="security"
      title="Security"
      description="Keep your operator account — and your travellers’ booking details — locked down."
      actions={
        <StatusPill tone={twoFactorEnabled ? 'success' : 'warning'}>
          {twoFactorEnabled ? 'Account protected' : '2FA is off'}
        </StatusPill>
      }
      floating={<ToastViewport toasts={toasts} onDismiss={dismiss} />}
    >
      <SettingsSection
        id="password"
        title="Password"
        description="Use a passphrase you don’t use anywhere else. Something like a line from a highlife song, with a number or two thrown in."
      >
        <form onSubmit={updatePassword} className="max-w-lg space-y-5">
          {passwordFields.map((field) => (
            <Field key={field.id} label={field.label} htmlFor={field.id}>
              <div className="relative">
                <input
                  id={field.id}
                  name={field.name}
                  type={showPasswords[field.id] ? 'text' : 'password'}
                  autoComplete={field.autoComplete}
                  required
                  minLength={field.name === 'currentPassword' ? undefined : 12}
                  onChange={field.name === 'newPassword' ? (event) => setNewPassword(event.target.value) : undefined}
                  placeholder={field.placeholder}
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  aria-label={`${showPasswords[field.id] ? 'Hide' : 'Show'} ${field.label.toLowerCase()}`}
                  aria-pressed={Boolean(showPasswords[field.id])}
                  onClick={() => togglePasswordVisibility(field.id)}
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                >
                  <Icon name={showPasswords[field.id] ? 'visibility' : 'visibility_off'} className="text-[20px]" />
                </button>
              </div>

              {field.name === 'newPassword' && (
                <div className="mt-3" aria-live="polite">
                  <div className="flex items-center gap-3">
                    <div className="flex h-1.5 flex-1 gap-1">
                      {[1, 2, 3, 4].map((segment) => (
                        <span key={segment} className="relative flex-1 overflow-hidden rounded-full bg-surface-container-high">
                          <span
                            className={`absolute inset-y-0 left-0 rounded-full transition-[width,background-color] duration-500 ease-out-expo ${strengthInfo.bar}`}
                            style={{ width: strength >= segment ? '100%' : '0%', transitionDelay: `${(segment - 1) * 60}ms` }}
                          />
                        </span>
                      ))}
                    </div>
                    <span className={`w-14 text-right text-[12px] font-medium transition-colors ${strengthInfo.color}`}>{strengthInfo.label}</span>
                  </div>
                  <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {passwordRules.map((rule) => {
                      const met = rule.test(newPassword);
                      return (
                        <li key={rule.label} className={`flex items-center gap-2 text-[12px] transition-colors duration-300 ${met ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full transition-all duration-300 ease-spring ${
                              met ? 'scale-100 bg-primary text-on-primary' : 'scale-90 border border-outline-variant'
                            }`}
                          >
                            {met && <Icon name="check" className="text-[12px]" />}
                          </span>
                          {rule.label}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </Field>
          ))}
          <button type="submit" className={`${primaryButton} w-full sm:w-auto`}>
            Update password
          </button>
        </form>
      </SettingsSection>

      <SettingsSection
        id="two-factor"
        title="Two-factor authentication"
        description="Ask for a six-digit code from an authenticator app whenever you sign in from a new device."
      >
        <div className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
          <div className="flex items-start gap-4 p-5">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 ${
                twoFactorEnabled ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              <Icon name={twoFactorEnabled ? 'verified_user' : 'shield'} filled={twoFactorEnabled} className="text-[22px]" />
            </span>
            <div className="min-w-0 flex-1">
              <p id="tfa-label" className="text-[15px] font-semibold text-on-surface">
                Authenticator app
              </p>
              <p id="tfa-desc" className="mt-0.5 text-[13px] text-on-surface-variant">
                {twoFactorEnabled
                  ? 'On · Google Authenticator on iPhone · 8 backup codes left'
                  : 'Off · anyone with your password can sign in'}
              </p>
            </div>
            <Toggle checked={twoFactorEnabled} onChange={toggleTwoFactor} label="Two-factor authentication" describedBy="tfa-desc" />
          </div>

          {!twoFactorEnabled && (
            <div className="animate-fade-in border-t border-outline-variant/70 bg-surface-container-low/60 p-5">
              <p className="eyebrow mb-4 text-on-surface-variant">Set up in three steps</p>
              <div className="flex flex-col gap-5 sm:flex-row">
                <div className="mx-auto h-32 w-32 shrink-0 rounded-xl border border-outline-variant/70 bg-white p-2 sm:mx-0">
                  <FauxQr />
                </div>
                <ol className="min-w-0 flex-1 space-y-3 text-[14px]">
                  <li className="flex gap-3">
                    <span className="tabular font-display text-[15px] text-primary">1</span>
                    <span className="text-on-surface-variant">Install Google Authenticator, Authy or 1Password on your phone.</span>
                  </li>
                  <li className="flex gap-3">
                    <span className="tabular font-display text-[15px] text-primary">2</span>
                    <span className="text-on-surface-variant">Scan the code, or enter the key <code className="rounded bg-surface-container px-1.5 py-0.5 text-[12px] text-on-surface">GHX4 KM27 ACCR</code></span>
                  </li>
                  <li className="flex gap-3">
                    <span className="tabular font-display text-[15px] text-primary">3</span>
                    <div className="min-w-0 flex-1">
                      <label htmlFor="tfa-code" className="text-on-surface-variant">
                        Enter the six-digit code it shows
                      </label>
                      <div className="mt-2 flex gap-2">
                        <input
                          id="tfa-code"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          value={setupCode}
                          onChange={(event) => setSetupCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="000000"
                          className={`${inputClass} tabular min-w-0 max-w-[9.5rem] text-center tracking-[0.35em]`}
                        />
                        <button type="button" onClick={toggleTwoFactor} disabled={setupCode.length !== 6} className={primaryButton}>
                          Verify
                        </button>
                      </div>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </SettingsSection>

      <SettingsSection
        id="recovery"
        title="Recovery"
        description="Where we’ll send a reset link if you ever lose access. Update these on your profile."
      >
        <ul className="divide-y divide-outline-variant/70 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
          {[
            { icon: 'mail', label: 'Email address', value: 'k***@ghanaxplore.com', aria: 'Edit recovery email in profile settings' },
            { icon: 'smartphone', label: 'Phone number', value: '+233 24 *** ****', aria: 'Edit recovery phone in profile settings' },
          ].map((item) => (
            <li key={item.label} className="flex items-center gap-3 px-4 py-3.5">
              <Icon name={item.icon} className="text-[20px] text-outline" />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium text-on-surface">{item.label}</p>
                <p className="tabular truncate text-[13px] text-on-surface-variant">{item.value}</p>
              </div>
              <Link
                href="/operator/settings"
                aria-label={item.aria}
                className="link-underline text-[13px] font-medium text-primary"
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      </SettingsSection>

      <SettingsSection
        id="sessions"
        title="Active sessions"
        description="Devices currently signed in to your account. Don’t recognise one? Sign it out and change your password."
        aside={
          <button type="button" onClick={removeOtherSessions} disabled={otherSessions.length === 0} className="press inline-flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[13px] font-medium text-error transition-colors hover:border-error/40 hover:bg-error/5 disabled:cursor-not-allowed disabled:opacity-40">
            <Icon name="logout" className="text-[18px]" />
            Sign out all others
          </button>
        }
      >
        <ul className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest">
          {sessions.map((session, index) => {
            const isLeaving = leaving.includes(session.id);
            return (
              <li
                key={session.id}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out-quart ${
                  isLeaving ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
                }`}
              >
                <div className="overflow-hidden">
                  <div className={`flex items-center gap-3 px-4 py-4 sm:gap-4 ${index > 0 ? 'border-t border-outline-variant/70' : ''}`}>
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        session.current ? 'bg-primary/10 text-primary' : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      <Icon name={session.icon} className="text-[21px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="text-[14px] font-medium text-on-surface">{session.device}</p>
                        {session.current && (
                          <StatusPill tone="success" pulse>
                            Active now
                          </StatusPill>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-on-surface-variant">
                        {session.browser} · {session.location}
                        {!session.current && <> · {session.lastActive}</>}
                      </p>
                    </div>
                    {!session.current && (
                      <button
                        type="button"
                        aria-label={`Sign out ${session.device}`}
                        onClick={() => removeSession(session.id)}
                        disabled={isLeaving}
                        className="press shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
          {sessions.length === 0 && (
            <li className="px-4 py-8 text-center text-[14px] text-on-surface-variant">No demo sessions remain in this list.</li>
          )}
        </ul>
      </SettingsSection>
    </SettingsShell>
  );
}
