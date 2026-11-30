'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/* ------------------------------------------------------------------ */
/*  Shared primitives for the admin analytics / reports / settings     */
/*  pages. Kept local to src/components/admin so other portals are     */
/*  unaffected.                                                        */
/* ------------------------------------------------------------------ */

export function AnalyticsIcon({
  name,
  className = '',
  filled = false,
}: {
  name: string;
  className?: string;
  filled?: boolean;
}) {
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

/** True once the element has scrolled into view (fires once). */
export function useAnalyticsInView<T extends Element>(ref: RefObject<T>, threshold = 0.25) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, threshold]);
  return inView;
}

/* ------------------------------------------------------------------ */
/*  Panel                                                              */
/* ------------------------------------------------------------------ */

export function AnalyticsPanel({
  title,
  description,
  actions,
  children,
  className = '',
  bodyClassName = 'p-5 sm:p-6',
  id,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`rounded-2xl border border-outline-variant/75 bg-surface-container-lowest shadow-soft ${className}`}
    >
      <header className="flex flex-col gap-3 border-b border-outline-variant/60 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-on-surface">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] leading-relaxed text-on-surface-variant">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Delta pill                                                         */
/* ------------------------------------------------------------------ */

export function AnalyticsDelta({ value, suffix = '%', label }: { value: number; suffix?: string; label?: string }) {
  const up = value > 0;
  const flat = value === 0;
  const tone = flat
    ? 'bg-surface-container text-on-surface-variant'
    : up
      ? 'bg-primary/10 text-primary'
      : 'bg-error/10 text-error';
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[12px] font-medium tabular ${tone}`}>
      <AnalyticsIcon
        name={flat ? 'trending_flat' : up ? 'arrow_upward' : 'arrow_downward'}
        className="text-[13px]"
      />
      {up ? '+' : ''}
      {value.toFixed(1)}
      {suffix}
      {label && <span className="sr-only"> {label}</span>}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Status pill                                                        */
/* ------------------------------------------------------------------ */

export type AnalyticsTone = 'success' | 'warning' | 'danger' | 'neutral';

const pillTones: Record<AnalyticsTone, { pill: string; dot: string }> = {
  success: { pill: 'bg-primary/10 text-primary', dot: 'bg-primary' },
  warning: { pill: 'bg-sunset-tint text-sunset', dot: 'bg-sunset' },
  danger: { pill: 'bg-error/10 text-error', dot: 'bg-error' },
  neutral: { pill: 'bg-surface-container text-on-surface-variant', dot: 'bg-outline' },
};

export function AnalyticsPill({
  tone,
  children,
  pulse = false,
}: {
  tone: AnalyticsTone;
  children: ReactNode;
  pulse?: boolean;
}) {
  const t = pillTones[tone];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${t.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${t.dot} ${pulse ? 'animate-pulse' : ''}`} />
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Segmented control with sliding indicator                           */
/* ------------------------------------------------------------------ */

export function AnalyticsSegmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = 'md',
  className = '',
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`relative grid rounded-xl bg-surface-container p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length;
        onChange(options[next].value);
        const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>('button');
        buttons[next]?.focus();
      }}
    >
      <span
        aria-hidden="true"
        className="absolute bottom-1 left-1 top-1 rounded-lg bg-surface-container-lowest shadow-soft transition-transform duration-500 ease-out-expo"
        style={{
          width: `calc((100% - 0.5rem) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={`relative z-10 whitespace-nowrap rounded-lg font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]'
            } ${active ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Toggle switch                                                      */
/* ------------------------------------------------------------------ */

export function AnalyticsSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  /** Visually hidden description for screen readers (optional). */
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={description}
      onClick={() => onChange(!checked)}
      className={`press relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 ease-out-quart focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 ${
        checked ? 'bg-primary' : 'bg-outline-variant'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-soft transition-transform duration-500 ease-spring ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      >
        <svg viewBox="0 0 12 12" className={`h-2.5 w-2.5 transition-opacity duration-300 ${checked ? 'opacity-100' : 'opacity-0'}`}>
          <path d="M2.5 6.2l2.2 2.2 4.8-4.8" fill="none" stroke="#0b6623" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/*  Toasts                                                             */
/* ------------------------------------------------------------------ */

export interface AnalyticsToast {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

export function useAnalyticsToasts(duration = 4200) {
  const [toasts, setToasts] = useState<AnalyticsToast[]>([]);
  const counter = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (message: string, tone: AnalyticsToast['tone'] = 'success') => {
      counter.current += 1;
      const id = counter.current;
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

  return { toasts, push, dismiss };
}

/** Render this as a direct child of PortalShell (never inside a transformed/animated wrapper). */
export function AnalyticsToastViewport({
  toasts,
  dismiss,
  raised = false,
}: {
  toasts: AnalyticsToast[];
  dismiss: (id: number) => void;
  /** Lift the stack when a sticky bottom bar is visible. */
  raised?: boolean;
}) {
  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-4 z-[80] flex flex-col items-end gap-2 transition-[bottom] duration-500 ease-out-expo sm:left-auto sm:right-6 ${
        raised ? 'bottom-28 sm:bottom-24' : 'bottom-5 sm:bottom-6'
      }`}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex w-full max-w-sm animate-slide-in-right items-start gap-3 rounded-xl bg-ink px-4 py-3 text-[14px] text-white shadow-lift"
        >
          <AnalyticsIcon
            name={toast.tone === 'error' ? 'error' : toast.tone === 'info' ? 'info' : 'check_circle'}
            filled
            className={`mt-px text-[18px] ${toast.tone === 'error' ? 'text-[#ffb4a9]' : 'text-secondary-container'}`}
          />
          <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
            className="-mr-1 -mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <AnalyticsIcon name="close" className="text-[16px]" />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Shared form classes                                                */
/* ------------------------------------------------------------------ */

export const analyticsInputClass =
  'w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-[14px] text-on-surface transition placeholder:text-outline focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10';

export const analyticsButton = {
  primary:
    'press inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50',
  secondary:
    'press inline-flex items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30 disabled:cursor-not-allowed disabled:opacity-50',
  ghost:
    'press inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface',
  icon: 'press inline-flex h-9 w-9 items-center justify-center rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface-variant transition-colors hover:border-on-surface/30 hover:text-on-surface',
} as const;
