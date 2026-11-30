'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { useLocaleHref } from '@/components/home/useLocaleHref';
import { authApi } from '@/lib/api/auth';
import { getApiErrorMessage } from '@/lib/api/client';
import { saveAccessToken } from '@/lib/auth/session';

interface AuthFormProps {
  defaultTab?: 'login' | 'signup';
}

type Tab = 'login' | 'signup';
type AccountType = 'tourist' | 'operator' | 'guide' | 'community_host' | 'investor';
type AuthSuccess = {
  tab: Tab;
  name: string;
  email: string;
  role: AccountType;
  destination: string;
  message?: string;
  emailVerified?: boolean;
};

const ACCOUNT_TYPES: { value: AccountType; label: string; icon: string; blurb: string; iconCls: string }[] = [
  { value: 'tourist', label: 'Traveller', icon: 'hiking', blurb: 'Book tours, save places offline', iconCls: 'text-primary' },
  { value: 'operator', label: 'Operator', icon: 'storefront', blurb: 'List sites, manage bookings', iconCls: 'text-sunset' },
  { value: 'guide', label: 'Guide', icon: 'badge', blurb: 'Offer tours as a licensed guide', iconCls: 'text-ocean' },
  { value: 'community_host', label: 'Community host', icon: 'groups', blurb: 'Share local experiences', iconCls: 'text-primary' },
  { value: 'investor', label: 'Investor', icon: 'trending_up', blurb: 'Support tourism businesses', iconCls: 'text-sunset' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GH_PHONE_RE = /^(?:\+?233|0)?[235]\d{8}$/;

const stagger = (i: number) => ({ ['--i' as string]: i }) as CSSProperties;

/* ---------- validation ---------- */

function validateEmail(v: string) {
  if (!v.trim()) return 'We need your email to find your account.';
  if (!EMAIL_RE.test(v.trim())) return 'That email looks incomplete — check for a missing @ or domain.';
  return '';
}

function passwordScore(pw: string) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (pw.length >= 14) score++;
  return pw.length < 8 ? Math.min(score, 1) : score;
}

const STRENGTH = [
  { label: 'Too short', tone: 'bg-outline-variant', text: 'text-on-surface-variant' },
  { label: 'Weak', tone: 'bg-error', text: 'text-error' },
  { label: 'Fair', tone: 'bg-sunset', text: 'text-sunset' },
  { label: 'Good', tone: 'bg-gold', text: 'text-gold-deep' },
  { label: 'Strong', tone: 'bg-primary', text: 'text-primary' },
];

/* ---------- small building blocks ---------- */

function Field({
  id,
  label,
  icon,
  error,
  hint,
  aside,
  children,
  style,
}: {
  id: string;
  label: string;
  icon: string;
  error?: string;
  hint?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div style={style}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-on-surface">
          {label}
        </label>
        {aside}
      </div>
      <div
        className={`group flex items-center gap-3 rounded-xl border bg-surface-container-lowest px-4 transition duration-300 focus-within:ring-4 ${
          error
            ? 'border-error/70 focus-within:border-error focus-within:ring-error/10'
            : 'border-outline-variant hover:border-on-surface/25 focus-within:border-primary focus-within:ring-primary/10'
        }`}
      >
        <span
          className={`material-symbols-outlined text-[20px] transition-colors ${
            error ? 'text-error' : 'text-outline group-focus-within:text-primary'
          }`}
          aria-hidden="true"
        >
          {icon}
        </span>
        {children}
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-2 flex animate-slide-down items-start gap-1.5 text-[13px] leading-snug text-error">
          <span className="material-symbols-outlined mt-px text-[16px]" aria-hidden="true">
            error
          </span>
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-[12.5px] leading-snug text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const inputCls =
  'w-full min-w-0 border-none bg-transparent py-3 text-[15px] text-on-surface placeholder:text-outline focus:outline-none focus:ring-0';

function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Hide password' : 'Show password'}
      aria-pressed={shown}
      className="-mr-2 flex h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-[12px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
        {shown ? 'visibility_off' : 'visibility'}
      </span>
      <span className="hidden sm:inline">{shown ? 'Hide' : 'Show'}</span>
    </button>
  );
}

function Spinner() {
  return (
    <span
      className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
      aria-hidden="true"
    />
  );
}

function GoogleIcon() {
  return (
    <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg className="h-[18px] w-[18px]" fill="#1877F2" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

/* ---------- main component ---------- */

export function AuthForm({ defaultTab = 'login' }: AuthFormProps) {
  const href = useLocaleHref();
  const [activeTab, setActiveTab] = useState<Tab>(defaultTab);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState<string | null>(null);
  const [success, setSuccess] = useState<AuthSuccess | null>(null);

  // Form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupAccountType, setSignupAccountType] = useState<AccountType>('tourist');
  const [signupPassword, setSignupPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 4500);
    return () => window.clearTimeout(t);
  }, [note]);

  const switchTab = (tab: Tab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setSubmitted(false);
    setTouched({});
    setShowPassword(false);
    setNote(null);
  };

  const errors = useMemo(() => {
    if (activeTab === 'login') {
      return {
        'login-email': validateEmail(loginEmail),
        'login-password': loginPassword ? '' : 'Enter your password to continue.',
      } as Record<string, string>;
    }
    const phoneDigits = signupPhone.replace(/[\s()-]/g, '');
    return {
      'signup-name': !signupName.trim()
        ? 'Enter your first and last name.'
        : signupName.trim().split(/\s+/).length < 2
          ? 'Please include your first and last name.'
          : '',
      'signup-email': validateEmail(signupEmail),
      'signup-phone':
        phoneDigits && !GH_PHONE_RE.test(phoneDigits)
          ? 'That doesn’t look like a Ghana number — try 024 123 4567 or +233 24 123 4567.'
          : '',
      'signup-password':
        signupPassword.length === 0
          ? 'Use at least 8 characters with uppercase, lowercase, and a number.'
          : signupPassword.length < 8 || !/[A-Z]/.test(signupPassword) || !/[a-z]/.test(signupPassword) || !/\d/.test(signupPassword)
            ? 'Use at least 8 characters with uppercase, lowercase, and a number.'
            : '',
      terms: termsAccepted ? '' : 'Please accept the terms so we can create your account.',
    } as Record<string, string>;
  }, [activeTab, loginEmail, loginPassword, signupName, signupEmail, signupPhone, signupPassword, termsAccepted]);

  const errorFor = (key: string) => ((touched[key] || submitted) && errors[key] ? errors[key] : undefined);
  const touch = (key: string) => () => setTouched((t) => (t[key] ? t : { ...t, [key]: true }));
  const describedBy = (key: string) => (errorFor(key) ? `${key}-error` : undefined);

  const score = passwordScore(signupPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const firstInvalid = Object.keys(errors).find((k) => errors[k]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }
    setIsLoading(true);
    setNote(null);
    try {
      if (activeTab === 'login') {
        const response = await authApi.login(loginEmail.trim(), loginPassword);
        const user = await authApi.me(response.access_token);
        saveAccessToken(response.access_token, rememberMe);
        const role = user.role.toLowerCase();
        const destination = role.includes('admin')
          ? '/admin'
          : ['operator', 'guide', 'community_host', 'investor'].includes(role)
            ? '/dashboard'
            : '/bookings';
        const accountType = ACCOUNT_TYPES.find((type) => type.value === role)?.value ?? 'tourist';

        setSuccess({
          tab: 'login',
          name: [user.first_name, user.last_name].filter(Boolean).join(' '),
          email: user.email,
          role: accountType,
          destination,
          emailVerified: user.email_verified,
        });
      } else {
        const [firstName, ...lastNameParts] = signupName.trim().split(/\s+/);
        const response = await authApi.register({
          email: signupEmail.trim(),
          password: signupPassword,
          first_name: firstName,
          last_name: lastNameParts.join(' '),
          ...(signupPhone.trim() ? { phone_number: signupPhone.trim() } : {}),
          account_type: signupAccountType,
        });

        setSuccess({
          tab: 'signup',
          name: signupName.trim(),
          email: signupEmail.trim(),
          role: signupAccountType,
          destination: '/login',
          message: response.message,
          emailVerified: response.email_verified,
        });
      }
    } catch (error) {
      setNote(getApiErrorMessage(error, 'We could not complete that request. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const resendVerification = async () => {
    if (!success) return;
    setIsLoading(true);
    setNote(null);
    try {
      const response = await authApi.resendEmailVerification(success.email);
      setNote(response.message);
    } catch (error) {
      setNote(getApiErrorMessage(error, 'We could not resend the verification email. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const onSocial = (provider: string) => {
    setNote(`${provider} sign-in isn’t connected in this preview yet — use your email for now.`);
  };

  /* ---------- success state ---------- */
  if (success) {
    const firstName = success.name.split(' ')[0];
    const roleLabel = ACCOUNT_TYPES.find((r) => r.value === success.role)?.label ?? 'Traveller';
    return (
      <div className="w-full max-w-[420px]">
        <div className="animate-scale-in rounded-3xl border border-outline-variant/70 bg-surface-container-lowest p-8 text-center shadow-soft sm:p-10" role="status">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
            <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
              check
            </span>
          </span>
          <h1 className="mt-6 font-display text-[30px] font-medium leading-tight tracking-tight text-on-surface">
            {success.tab === 'login' ? 'Welcome back.' : `Akwaaba, ${firstName}.`}
          </h1>
          <p className="mx-auto mt-3 max-w-[300px] text-[15px] leading-relaxed text-on-surface-variant">
            {success.tab === 'login'
              ? `You’re signed in as ${success.email}. Your saved places and tickets are ready.`
              : `${success.message ?? `Your ${roleLabel.toLowerCase()} account has been created.`} ${
                  success.emailVerified ? 'Your email is verified.' : `Check ${success.email} for a verification link before signing in.`
                }`}
          </p>
          <div className="mt-8 flex flex-col gap-3">
            {!success.emailVerified && (
              <button
                type="button"
                onClick={resendVerification}
                disabled={isLoading}
                className="press inline-flex items-center justify-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-5 py-3 text-[14px] font-medium text-on-surface transition-colors hover:border-primary/40 disabled:cursor-wait disabled:opacity-70"
              >
                {isLoading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" aria-hidden="true" />}
                {isLoading ? 'Sending…' : 'Resend verification email'}
              </button>
            )}
            <Link
              href={href(success.destination)}
              className="press group inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-[14px] font-medium text-white transition-colors duration-300 hover:bg-primary"
            >
              {success.tab === 'signup'
                ? 'Continue to sign in'
                : success.destination === '/admin'
                  ? 'Open admin'
                  : success.destination === '/dashboard'
                    ? 'Open your dashboard'
                    : 'See my bookings'}
              <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true">
                arrow_forward
              </span>
            </Link>
            <button
              type="button"
              onClick={() => {
                setSuccess(null);
                setSubmitted(false);
                setTouched({});
              }}
              className="text-[13px] font-medium text-on-surface-variant transition-colors hover:text-on-surface"
            >
              Not you? Go back
            </button>
          </div>
          {note && (
            <p role="status" className="mt-5 rounded-xl border border-outline-variant/70 bg-surface-container-low px-4 py-3 text-left text-[13px] text-on-surface">
              {note}
            </p>
          )}
        </div>
      </div>
    );
  }

  /* ---------- forms ---------- */
  const isLogin = activeTab === 'login';

  return (
    <div className="w-full max-w-[420px]">
      {/* Heading */}
      <div key={`head-${activeTab}`} className="animate-fade-up">
        <p className="eyebrow text-primary">{isLogin ? 'Sign in' : 'New here'}</p>
        <h1 className="mt-4 font-display text-[32px] font-medium leading-[1.1] tracking-tight text-on-surface sm:text-[38px]">
          {isLogin ? 'Good to see you again.' : 'Start your Ghana trip here.'}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-on-surface-variant">
          {isLogin
            ? 'Pick up where you left off — your tickets and saved places are waiting.'
            : 'One account for tickets, offline guides and Mobile Money checkout.'}
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Account access"
        className="relative mt-8 grid grid-cols-2 rounded-full border border-outline-variant/70 bg-surface-container-low p-1"
      >
        <span
          aria-hidden="true"
          className={`absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-full bg-surface-container-lowest shadow-soft ring-1 ring-outline-variant/60 transition-transform duration-500 ease-out-expo ${
            isLogin ? 'translate-x-0' : 'translate-x-full'
          }`}
        />
        {(
          [
            { id: 'login', label: 'Log in' },
            { id: 'signup', label: 'Sign up' },
          ] as const
        ).map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={active}
              aria-controls={`form-${t.id}`}
              onClick={() => switchTab(t.id)}
              className={`relative z-10 rounded-full py-2.5 text-[14px] font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                active ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* LOGIN FORM */}
      {isLogin && (
        <form
          key="login"
          id="form-login"
          role="tabpanel"
          aria-labelledby="tab-login"
          onSubmit={handleSubmit}
          noValidate
          className="stagger mt-8 space-y-5"
        >
          <Field id="login-email" label="Email address" icon="mail" error={errorFor('login-email')} style={stagger(0)}>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="ama.owusu@example.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              onBlur={touch('login-email')}
              aria-invalid={!!errorFor('login-email')}
              aria-describedby={describedBy('login-email')}
              className={inputCls}
            />
          </Field>

          <Field
            id="login-password"
            label="Password"
            icon="lock"
            error={errorFor('login-password')}
            style={stagger(1)}
            aside={
              <Link
                  href={`${href('/forgot-password')}${loginEmail.trim() ? `?email=${encodeURIComponent(loginEmail.trim())}` : ''}`}
                  className="link-underline text-[13px] font-medium text-primary"
              >
                  Forgot password?
              </Link>
            }
          >
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              onBlur={touch('login-password')}
              aria-invalid={!!errorFor('login-password')}
              aria-describedby={describedBy('login-password')}
              className={inputCls}
            />
            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
          </Field>

          <label className="flex cursor-pointer items-center gap-2.5 text-[14px] text-on-surface-variant" style={stagger(2)}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-outline-variant accent-primary"
            />
            Keep me signed in on this device
          </label>

          <div style={stagger(3)}>
            <button
              type="submit"
              disabled={isLoading}
              aria-busy={isLoading}
              className="press flex w-full items-center justify-center gap-2.5 rounded-full bg-ink px-5 py-3.5 text-[15px] font-medium text-white transition-colors duration-300 hover:bg-primary disabled:cursor-wait disabled:bg-ink/85"
            >
              {isLoading ? (
                <>
                  <Spinner /> Signing you in…
                </>
              ) : (
                'Log in'
              )}
            </button>
          </div>

          <SocialBlock onSocial={onSocial} style={stagger(4)} />

          <p className="pt-2 text-center text-[14px] text-on-surface-variant" style={stagger(5)}>
            New to GhanaXplore?{' '}
            <button type="button" onClick={() => switchTab('signup')} className="link-underline font-medium text-primary">
              Create an account
            </button>
          </p>
        </form>
      )}

      {/* SIGNUP FORM */}
      {!isLogin && (
        <form
          key="signup"
          id="form-signup"
          role="tabpanel"
          aria-labelledby="tab-signup"
          onSubmit={handleSubmit}
          noValidate
          className="stagger mt-8 space-y-5"
        >
          <fieldset style={stagger(0)}>
            <legend className="mb-2 text-[13px] font-medium text-on-surface">I’m joining as a</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ACCOUNT_TYPES.map((type) => {
                const checked = signupAccountType === type.value;
                return (
                  <label
                    key={type.value}
                    className={`relative flex cursor-pointer flex-col rounded-xl border px-3 py-3 transition duration-300 ease-out-expo focus-within:ring-4 focus-within:ring-primary/10 ${
                      checked
                        ? 'border-primary bg-primary/[0.04]'
                        : 'border-outline-variant bg-surface-container-lowest hover:border-on-surface/25'
                    }`}
                  >
                    <input
                      type="radio"
                      name="account-type"
                      id={`account-type-${type.value}`}
                      value={type.value}
                      checked={checked}
                      onChange={() => setSignupAccountType(type.value)}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between">
                      <span
                        className={`material-symbols-outlined text-[20px] transition-colors ${checked ? type.iconCls : 'text-outline'}`}
                        aria-hidden="true"
                      >
                        {type.icon}
                      </span>
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border transition-colors ${
                          checked ? 'border-primary bg-primary' : 'border-outline-variant'
                        }`}
                        aria-hidden="true"
                      >
                        <span className={`h-1.5 w-1.5 rounded-full bg-white transition-transform duration-300 ease-spring ${checked ? 'scale-100' : 'scale-0'}`} />
                      </span>
                    </span>
                    <span className="mt-2.5 text-[14px] font-medium text-on-surface">{type.label}</span>
                    <span className="mt-0.5 hidden text-[12px] leading-snug text-on-surface-variant sm:block">{type.blurb}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <Field id="signup-name" label="Full name" icon="person" error={errorFor('signup-name')} style={stagger(1)}>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              placeholder="Kwame Mensah"
              value={signupName}
              onChange={(e) => setSignupName(e.target.value)}
              onBlur={touch('signup-name')}
              aria-invalid={!!errorFor('signup-name')}
              aria-describedby={describedBy('signup-name')}
              className={inputCls}
            />
          </Field>

          <Field id="signup-email" label="Email address" icon="mail" error={errorFor('signup-email')} style={stagger(2)}>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="kwame.mensah@example.com"
              value={signupEmail}
              onChange={(e) => setSignupEmail(e.target.value)}
              onBlur={touch('signup-email')}
              aria-invalid={!!errorFor('signup-email')}
              aria-describedby={describedBy('signup-email')}
              className={inputCls}
            />
          </Field>

          <Field
            id="signup-phone"
            label="Phone number"
            icon="call"
            error={errorFor('signup-phone')}
            hint="For Mobile Money receipts and day-of-tour updates by SMS."
            aside={<span className="text-[12px] text-outline">Optional</span>}
            style={stagger(3)}
          >
            <input
              id="signup-phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="024 123 4567"
              value={signupPhone}
              onChange={(e) => setSignupPhone(e.target.value)}
              onBlur={touch('signup-phone')}
              aria-invalid={!!errorFor('signup-phone')}
              aria-describedby={errorFor('signup-phone') ? 'signup-phone-error' : 'signup-phone-hint'}
              className={inputCls}
            />
          </Field>

          <div style={stagger(4)}>
            <Field id="signup-password" label="Password" icon="lock" error={errorFor('signup-password')}>
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                onBlur={touch('signup-password')}
                aria-invalid={!!errorFor('signup-password')}
                aria-describedby={`${describedBy('signup-password') ?? ''} signup-password-strength`.trim()}
                className={inputCls}
              />
              <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((s) => !s)} />
            </Field>

            {/* Strength meter */}
            <div id="signup-password-strength" className="mt-3" aria-live="polite">
              <div className="flex gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((n) => (
                  <span key={n} className="relative h-1 flex-1 overflow-hidden rounded-full bg-surface-container-high">
                    <span
                      className={`absolute inset-y-0 left-0 rounded-full transition-[width,background-color] duration-500 ease-out-expo ${STRENGTH[score].tone}`}
                      style={{ width: score >= n ? '100%' : '0%' }}
                    />
                  </span>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[12px]">
                <span className={`font-medium transition-colors ${signupPassword ? STRENGTH[score].text : 'text-outline'}`}>
                  {signupPassword ? `Strength: ${STRENGTH[score].label}` : 'Password strength'}
                </span>
                <span className="text-on-surface-variant">
                  {signupPassword && score < 3 ? 'Use uppercase, lowercase and a number' : signupPassword ? 'Nicely done' : ''}
                </span>
              </div>
            </div>
          </div>

          <div style={stagger(5)}>
            <label htmlFor="terms" className="flex cursor-pointer items-start gap-2.5 text-[14px] leading-snug text-on-surface-variant">
              <input
                id="terms"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => {
                  setTermsAccepted(e.target.checked);
                  touch('terms')();
                }}
                aria-invalid={!!errorFor('terms')}
                aria-describedby={describedBy('terms')}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-outline-variant accent-primary"
              />
              <span>
                I agree to the{' '}
                <Link href={href('/terms')} className="link-underline font-medium text-on-surface">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href={href('/privacy')} className="link-underline font-medium text-on-surface">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            {errorFor('terms') && (
              <p id="terms-error" role="alert" className="mt-2 animate-slide-down pl-[26px] text-[13px] text-error">
                {errorFor('terms')}
              </p>
            )}
          </div>

          <div style={stagger(6)}>
            <button
              type="submit"
              disabled={isLoading}
              aria-busy={isLoading}
              className="press flex w-full items-center justify-center gap-2.5 rounded-full bg-primary px-5 py-3.5 text-[15px] font-medium text-on-primary transition-colors duration-300 hover:bg-ink disabled:cursor-wait disabled:bg-primary/85"
            >
              {isLoading ? (
                <>
                  <Spinner /> Creating your account…
                </>
              ) : (
                'Create account'
              )}
            </button>
          </div>

          <SocialBlock onSocial={onSocial} style={stagger(7)} label="Or sign up with" />

          <p className="pt-2 text-center text-[14px] text-on-surface-variant" style={stagger(8)}>
            Already have an account?{' '}
            <button type="button" onClick={() => switchTab('login')} className="link-underline font-medium text-primary">
              Log in
            </button>
          </p>
        </form>
      )}

      {/* Transient notice */}
      <div aria-live="polite" className="min-h-0">
        {note && (
          <p className="mt-5 flex animate-slide-down items-start gap-2.5 rounded-xl border border-outline-variant/70 bg-surface-container-low px-4 py-3 text-[13px] leading-snug text-on-surface">
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              info
            </span>
            {note}
          </p>
        )}
      </div>

      {/* Footer */}
      <div className="mt-12 flex flex-col items-center gap-4 border-t border-outline-variant/60 pt-6 text-center animate-fade-in" style={{ animationDelay: '600ms' }}>
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-outline-variant/70 bg-surface-container-lowest">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="5" y="3" width="14" height="18" rx="2" fill="#0b6623" />
              <path d="M12 8.5L13.1 11.2H16L13.7 12.8L14.6 15.5L12 13.8L9.4 15.5L10.3 12.8L8 11.2H10.9L12 8.5Z" fill="#f5b700" />
              <line x1="8" y1="16" x2="16" y2="16" stroke="#f5b700" strokeWidth="1" />
            </svg>
          </span>
          <p className="text-left text-[12px] leading-tight text-on-surface-variant">
            <span className="block font-medium text-on-surface">Ghana Tourism Authority</span>
            Verified booking partner
          </p>
        </div>
        <p className="flex items-center gap-3 text-[12px] text-on-surface-variant">
          <span>&copy; {new Date().getFullYear()} GhanaXplore</span>
          <span className="h-3 w-px bg-outline-variant" aria-hidden="true" />
          <Link href={href('/terms')} className="link-underline hover:text-on-surface">Terms</Link>
          <Link href={href('/privacy')} className="link-underline hover:text-on-surface">Privacy</Link>
          <Link href={href('/support')} className="link-underline hover:text-on-surface">Support</Link>
        </p>
      </div>
    </div>
  );
}

function SocialBlock({
  onSocial,
  style,
  label = 'Or continue with',
}: {
  onSocial: (provider: string) => void;
  style?: CSSProperties;
  label?: string;
}) {
  return (
    <div style={style}>
      <div className="my-2 flex items-center gap-4" aria-hidden="true">
        <span className="h-px flex-1 bg-outline-variant/70" />
        <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-outline">{label}</span>
        <span className="h-px flex-1 bg-outline-variant/70" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {[
          { name: 'Google', icon: <GoogleIcon /> },
          { name: 'Facebook', icon: <FacebookIcon /> },
        ].map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => onSocial(p.name)}
            className="press flex items-center justify-center gap-2.5 rounded-full border border-outline-variant bg-surface-container-lowest py-3 text-[14px] font-medium text-on-surface transition-colors duration-300 hover:border-on-surface/30 hover:bg-surface-container-low"
          >
            {p.icon}
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
