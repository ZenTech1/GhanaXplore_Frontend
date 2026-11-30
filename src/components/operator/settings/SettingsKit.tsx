'use client';

import Link from 'next/link';
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { PageHeading, PortalShell } from '@/components/portal/PortalShell';

/* ------------------------------------------------------------------ */
/*  Primitives                                                         */
/* ------------------------------------------------------------------ */

export function Icon({ name, className = '', filled = false }: { name: string; className?: string; filled?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
    >
      {name}
    </span>
  );
}

export const inputClass =
  'w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-[15px] text-on-surface placeholder:text-outline transition duration-200 hover:border-on-surface/25 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10';

export const primaryButton =
  'press inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[14px] font-medium text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50';

export const secondaryButton =
  'press inline-flex items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-5 py-2.5 text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30 disabled:cursor-not-allowed disabled:opacity-50';

export function Field({
  label,
  htmlFor,
  hint,
  aside,
  children,
  className = '',
}: {
  label: string;
  htmlFor: string;
  hint?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-on-surface">
          {label}
        </label>
        {aside && <span className="text-[12px] text-on-surface-variant">{aside}</span>}
      </div>
      {children}
      {hint && <p className="mt-1.5 text-[12px] leading-relaxed text-on-surface-variant">{hint}</p>}
    </div>
  );
}

type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const pillTones: Record<PillTone, string> = {
  success: 'bg-primary/10 text-primary',
  warning: 'bg-secondary-container/25 text-on-secondary-container',
  danger: 'bg-error/10 text-error',
  neutral: 'bg-surface-container text-on-surface-variant',
  info: 'bg-ink/[0.06] text-ink',
};

export function StatusPill({ tone, children, pulse = false }: { tone: PillTone; children: ReactNode; pulse?: boolean }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${pillTones[tone]}`}>
      <span className="relative flex h-1.5 w-1.5">
        {pulse && <span className="absolute inset-0 animate-ping rounded-full bg-current opacity-50" />}
        <span className="relative h-1.5 w-1.5 rounded-full bg-current" />
      </span>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Toggle switch                                                      */
/* ------------------------------------------------------------------ */

export function Toggle({
  checked,
  onChange,
  label,
  size = 'md',
  disabled = false,
  describedBy,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  describedBy?: string;
}) {
  const track = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
  const thumb = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const shift = size === 'sm' ? 'translate-x-4' : 'translate-x-5';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`group relative inline-flex shrink-0 items-center rounded-full p-0.5 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-40 ${track} ${
        checked ? 'bg-primary' : 'bg-outline-variant hover:bg-outline/60'
      }`}
    >
      <span
        aria-hidden="true"
        className={`${thumb} rounded-full bg-white shadow-[0_1px_3px_rgba(18,32,25,0.28)] transition-transform duration-500 ease-spring group-active:scale-x-110 ${
          checked ? shift : 'translate-x-0'
        }`}
      />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Segmented control                                                  */
/* ------------------------------------------------------------------ */

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
  label: string;
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const next = (index + delta + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="relative grid rounded-xl bg-surface-container p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-1 left-1 rounded-lg border border-outline-variant/60 bg-surface-container-lowest shadow-soft transition-transform duration-500 ease-out-expo"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
      />
      {options.map((option, i) => {
        const selected = i === index;
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[i] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={`relative z-10 truncate rounded-lg px-2 py-2 text-[13px] font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              selected ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Section (classic two-column settings row)                          */
/* ------------------------------------------------------------------ */

export function SettingsSection({
  title,
  description,
  children,
  id,
  aside,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  id?: string;
  aside?: ReactNode;
}) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="grid scroll-mt-32 grid-cols-1 gap-5 border-t border-outline-variant/70 py-8 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10 xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] xl:gap-14"
    >
      <div>
        <h2 id={headingId} className="text-[15px] font-semibold text-on-surface">
          {title}
        </h2>
        {description && <p className="mt-1.5 text-[14px] leading-relaxed text-on-surface-variant">{description}</p>}
        {aside && <div className="mt-4">{aside}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Settings sub-navigation                                            */
/* ------------------------------------------------------------------ */

export type SettingsKey = 'profile' | 'security' | 'notifications' | 'payments' | 'verification';

const SETTINGS_NAV: Array<{ key: SettingsKey; label: string; hint: string; icon: string; href: string }> = [
  { key: 'profile', label: 'Profile', hint: 'Your public identity', icon: 'person', href: '/operator/settings' },
  { key: 'security', label: 'Security', hint: 'Password, 2FA, sessions', icon: 'lock', href: '/operator/settings/security' },
  { key: 'notifications', label: 'Notifications', hint: 'Email, SMS and push', icon: 'notifications', href: '/operator/settings/notifications' },
  { key: 'payments', label: 'Payments', hint: 'Payouts and tax', icon: 'account_balance_wallet', href: '/operator/settings/payments' },
  { key: 'verification', label: 'Verification', hint: 'GTA compliance', icon: 'verified_user', href: '/operator/settings/verification' },
];

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface IndicatorRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Persists between client-side navigations so the indicator can glide
// from the previous tab to the new one even though the page remounts.
let lastIndicator: IndicatorRect | null = null;

function SettingsNav({ active }: { active: SettingsKey }) {
  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<Partial<Record<SettingsKey, HTMLAnchorElement | null>>>({});
  const [target, setTarget] = useState<SettingsKey>(active);
  const [rect, setRect] = useState<IndicatorRect | null>(lastIndicator);
  const [animate, setAnimate] = useState(false);

  const measure = useCallback((key: SettingsKey) => {
    const el = itemRefs.current[key];
    if (!el) return null;
    const next = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    lastIndicator = next;
    return next;
  }, []);

  // First paint: start at the previous position, then glide to the active tab.
  useIsoLayoutEffect(() => {
    const list = listRef.current;
    const el = itemRefs.current[active];
    if (list && el && list.scrollWidth > list.clientWidth) {
      list.scrollLeft = el.offsetLeft - (list.clientWidth - el.offsetWidth) / 2;
    }
    if (!lastIndicator) setRect(measure(active));
    // Double rAF so the starting position is painted before we transition.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        setAnimate(true);
        setRect(measure(active));
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [active, measure]);

  const transition = animate ? 'transition-[transform,width,height] duration-500 ease-out-expo' : '';

  useEffect(() => {
    if (!animate) return;
    setRect(measure(target));
  }, [animate, target, measure]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setRect(measure(target)));
    observer.observe(list);
    return () => observer.disconnect();
  }, [target, measure]);

  return (
    <nav
      aria-label="Settings sections"
      className="sticky top-16 z-20 -mx-4 mb-8 border-b border-outline-variant/70 bg-background/95 px-4 backdrop-blur-md sm:-mx-6 sm:px-6 lg:top-24 lg:mx-0 lg:mb-0 lg:self-start lg:border-b-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none"
    >
      <ul ref={listRef} className="hide-scrollbar relative flex gap-1 overflow-x-auto lg:flex-col lg:gap-0.5 lg:overflow-visible">
        {rect && (
          <>
            {/* Mobile: sliding underline */}
            <li
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-primary lg:hidden ${transition}`}
              style={{ width: rect.w, transform: `translate3d(${rect.x}px, 0, 0)` }}
            />
            {/* Desktop: sliding paper pill */}
            <li
              aria-hidden="true"
              className={`pointer-events-none absolute left-0 top-0 hidden w-full rounded-xl border border-outline-variant/70 bg-surface-container-lowest shadow-soft lg:block ${transition}`}
              style={{ height: rect.h, transform: `translate3d(0, ${rect.y}px, 0)` }}
            >
              <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" />
            </li>
          </>
        )}
        {SETTINGS_NAV.map((item) => {
          const isActive = item.key === active;
          const isTarget = item.key === target;
          return (
            <li key={item.key} className="relative z-10 shrink-0">
              <Link
                href={item.href}
                ref={(node) => {
                  itemRefs.current[item.key] = node;
                }}
                onClick={() => setTarget(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex items-center gap-2 whitespace-nowrap px-3 py-3.5 text-[14px] font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 lg:gap-3 lg:rounded-xl lg:px-3 lg:py-2.5 ${
                  isTarget ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon
                  name={item.icon}
                  filled={isTarget}
                  className={`text-[19px] transition-colors duration-300 ${isTarget ? 'text-primary' : 'text-outline group-hover:text-on-surface-variant'}`}
                />
                <span className="lg:flex lg:flex-col">
                  <span>{item.label}</span>
                  <span className="hidden text-[12px] font-normal text-on-surface-variant lg:block">{item.hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 hidden border-t border-outline-variant/70 pt-5 text-[12px] leading-relaxed text-on-surface-variant lg:block">
        Changes to your profile and payouts are reviewed by the GTA operator desk in Accra within one working day.
      </p>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/*  Settings shell                                                     */
/* ------------------------------------------------------------------ */

const SECTION_LABEL: Record<SettingsKey, string> = {
  profile: 'Profile',
  security: 'Security',
  notifications: 'Notifications',
  payments: 'Payments',
  verification: 'Verification',
};

export function SettingsShell({
  section,
  title,
  description,
  actions,
  children,
  floating,
}: {
  section: SettingsKey;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  /** Fixed-position UI (save bar, toasts, dialogs). Rendered outside animated wrappers. */
  floating?: ReactNode;
}) {
  return (
    <PortalShell
      portal="operator"
      activeHref="/operator/settings"
      breadcrumbs={[{ label: 'Settings', href: '/operator/settings' }, { label: SECTION_LABEL[section] }]}
    >
      <PageHeading eyebrow="Account settings" title={title} description={description} actions={actions} />
      <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-16">
        <SettingsNav active={section} />
        <div
          className="min-w-0 animate-fade-up [&>section:first-child]:border-t-0 [&>section:first-child]:pt-0 lg:[&>section:first-child]:pt-1"
          style={{ animationDelay: '140ms' }}
        >
          {children}
        </div>
      </div>
      {floating}
    </PortalShell>
  );
}

/* ------------------------------------------------------------------ */
/*  Save bar                                                           */
/* ------------------------------------------------------------------ */

export function SaveBar({
  visible,
  onDiscard,
  onSave,
  formId,
  message = 'You have unsaved changes',
  saveLabel = 'Save changes',
}: {
  visible: boolean;
  onDiscard: () => void;
  onSave?: () => void;
  formId?: string;
  message?: string;
  saveLabel?: string;
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 lg:left-64">
      <div
        role="region"
        aria-label="Unsaved changes"
        aria-hidden={!visible}
        className={`flex w-full max-w-xl items-center gap-2 rounded-2xl bg-ink py-2.5 pl-4 pr-2.5 text-white shadow-lift transition-[transform,opacity,visibility] duration-500 ease-out-expo sm:gap-3 ${
          visible ? 'pointer-events-auto visible translate-y-0 opacity-100' : 'invisible translate-y-[140%] opacity-0'
        }`}
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="absolute inset-0 animate-ping rounded-full bg-secondary-container opacity-60" />
          <span className="relative h-2 w-2 rounded-full bg-secondary-container" />
        </span>
        <p className="min-w-0 flex-1 truncate text-[14px] text-white/85">{message}</p>
        <button
          type="button"
          onClick={onDiscard}
          className="press rounded-xl px-3 py-2 text-[14px] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          Discard
        </button>
        <button
          type={formId ? 'submit' : 'button'}
          form={formId}
          onClick={formId ? undefined : onSave}
          className="press rounded-xl bg-secondary-container px-4 py-2 text-[14px] font-semibold text-on-secondary-fixed transition-colors hover:bg-secondary-fixed"
        >
          {saveLabel}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Toasts                                                             */
/* ------------------------------------------------------------------ */

export type ToastTone = 'success' | 'info' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export function useToasts(duration = 4800) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastTone = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((current) => [...current.slice(-2), { id, message, tone }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), duration),
      );
    },
    [dismiss, duration],
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((timer) => clearTimeout(timer));
  }, []);

  return { toasts, notify, dismiss };
}

const toastIcon: Record<ToastTone, { icon: string; className: string }> = {
  success: { icon: 'check_circle', className: 'text-primary' },
  info: { icon: 'info', className: 'text-secondary' },
  error: { icon: 'error', className: 'text-error' },
};

export function ToastViewport({
  toasts,
  onDismiss,
  raised = false,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
  raised?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-3 transition-[bottom] duration-500 ease-out-expo sm:inset-x-auto sm:right-6 sm:items-end sm:px-0 ${
        raised ? 'bottom-24' : 'bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-6'
      }`}
    >
      {toasts.map((toast) => {
        const tone = toastIcon[toast.tone];
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest py-3 pl-4 pr-2 shadow-lift sm:animate-slide-in-right"
          >
            <Icon name={tone.icon} filled className={`mt-0.5 text-[20px] ${tone.className}`} />
            <p className="min-w-0 flex-1 py-0.5 text-[14px] leading-snug text-on-surface">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            >
              <Icon name="close" className="text-[18px]" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
