'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/* ------------------------------------------------------------------ */
/*  Icon                                                               */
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

/* ------------------------------------------------------------------ */
/*  Status pill                                                        */
/* ------------------------------------------------------------------ */

export type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const toneClass: Record<Tone, string> = {
  success: 'bg-primary/10 text-primary',
  warning: 'bg-sunset-tint text-sunset',
  danger: 'bg-error/10 text-error',
  neutral: 'bg-surface-container text-on-surface-variant',
  info: 'bg-ocean-tint text-ocean',
};

const dotClass: Record<Tone, string> = {
  success: 'bg-primary',
  warning: 'bg-sunset',
  danger: 'bg-error',
  neutral: 'bg-outline',
  info: 'bg-ocean',
};

export function Pill({ tone, children, live = false }: { tone: Tone; children: ReactNode; live?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${toneClass[tone]}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {live && <span className={`absolute inset-0 animate-ping rounded-full opacity-60 ${dotClass[tone]}`} />}
        <span className={`relative h-1.5 w-1.5 rounded-full ${dotClass[tone]}`} />
      </span>
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Keyboard hint                                                      */
/* ------------------------------------------------------------------ */

export function Kbd({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <kbd
      className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-md border px-1 font-body text-[11px] font-medium leading-none ${
        dark ? 'border-white/20 bg-white/10 text-white/80' : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
      }`}
    >
      {children}
    </kbd>
  );
}

/** True when the keyboard event originated from a text field (so shortcuts should be ignored). */
export function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/* ------------------------------------------------------------------ */
/*  Toasts                                                             */
/* ------------------------------------------------------------------ */

export interface Toast {
  id: number;
  message: string;
  tone: 'success' | 'danger' | 'neutral';
  action?: { label: string; onClick: () => void };
}

export function useToasts(timeout = 4800) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const push = useCallback(
    (message: string, tone: Toast['tone'] = 'neutral', action?: Toast['action']) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((current) => [...current.slice(-2), { id, message, tone, action }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), timeout),
      );
      return id;
    },
    [dismiss, timeout],
  );

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((timer) => clearTimeout(timer));
  }, []);

  return { toasts, push, dismiss };
}

export function ToastViewport({
  toasts,
  onDismiss,
  raised = false,
}: {
  toasts: Toast[];
  onDismiss: (id: number) => void;
  /** Lift the stack (e.g. when a bottom action bar is visible). `'below-xl'` lifts it only under the xl breakpoint. */
  raised?: boolean | 'below-xl';
}) {
  const position =
    raised === 'below-xl' ? 'bottom-24 xl:bottom-6' : raised ? 'bottom-24' : 'bottom-4 sm:bottom-6';
  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-3 z-[90] flex flex-col items-center gap-2 transition-[bottom] duration-500 ease-out-expo sm:inset-x-auto sm:right-6 sm:items-end ${position}`}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-center gap-3 rounded-2xl bg-ink py-3 pl-4 pr-2 text-[14px] text-white shadow-lift"
        >
          <Icon
            name={toast.tone === 'success' ? 'check_circle' : toast.tone === 'danger' ? 'do_not_disturb_on' : 'info'}
            filled
            className={`text-[20px] ${
              toast.tone === 'success' ? 'text-secondary-container' : toast.tone === 'danger' ? 'text-[#ffb4a6]' : 'text-white/70'
            }`}
          />
          <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick();
                onDismiss(toast.id);
              }}
              className="press rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-secondary-container transition-colors hover:bg-white/10"
            >
              {toast.action.label}
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Body scroll lock + Escape                                          */
/* ------------------------------------------------------------------ */

export function useOverlay(open: boolean, onClose: () => void, lockScroll = true) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeRef.current();
      }
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    if (lockScroll) document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      if (lockScroll) document.body.style.overflow = previous;
    };
  }, [open, lockScroll]);
}

/* ------------------------------------------------------------------ */
/*  Confirm dialog                                                     */
/* ------------------------------------------------------------------ */

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = 'primary',
  icon,
  onConfirm,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  tone?: 'primary' | 'danger' | 'warning';
  icon?: string;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useOverlay(open, onClose);

  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => confirmRef.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
  }, [open]);

  if (!open) return null;

  const confirmClass =
    tone === 'danger'
      ? 'bg-error text-on-error hover:bg-error/90'
      : tone === 'warning'
        ? 'bg-secondary-container text-on-secondary-container hover:bg-secondary-fixed'
        : 'bg-ink text-white hover:bg-primary';
  const iconClass =
    tone === 'danger' ? 'bg-error/10 text-error' : tone === 'warning' ? 'bg-secondary-container/30 text-secondary' : 'bg-primary/10 text-primary';

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 animate-fade-in bg-ink/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="relative w-full animate-scale-in rounded-t-3xl bg-surface-container-lowest p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-lift sm:max-w-md sm:rounded-3xl"
      >
        <div className="flex items-start gap-4">
          {icon && (
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconClass}`}>
              <Icon name={icon} className="text-[20px]" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 id="confirm-title" className="font-display text-[22px] font-medium leading-tight tracking-tight text-on-surface">
              {title}
            </h2>
            {description && <div className="mt-2 text-[14px] leading-relaxed text-on-surface-variant">{description}</div>}
          </div>
        </div>
        {children && <div className="mt-5">{children}</div>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="press rounded-xl border border-outline-variant bg-surface-container-lowest px-5 py-2.5 text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className={`press rounded-xl px-5 py-2.5 text-[14px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
        <p className="mt-4 hidden items-center justify-end gap-1.5 text-[12px] text-outline sm:flex">
          <Kbd>Esc</Kbd> to cancel
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Severity meter                                                     */
/* ------------------------------------------------------------------ */

export function SeverityMeter({ level, showLabel = false }: { level: 'High Risk' | 'Medium' | 'Low'; showLabel?: boolean }) {
  const filled = level === 'High Risk' ? 3 : level === 'Medium' ? 2 : 1;
  const color = level === 'High Risk' ? 'bg-error' : level === 'Medium' ? 'bg-sunset' : 'bg-primary/70';
  const label = level === 'High Risk' ? 'High' : level;
  return (
    <span className="inline-flex items-center gap-2" title={`${label} severity`}>
      <span className="flex items-end gap-[3px]" aria-hidden="true">
        {[0, 1, 2].map((bar) => (
          <span
            key={bar}
            className={`w-[4px] rounded-full transition-colors ${bar < filled ? color : 'bg-outline-variant'}`}
            style={{ height: 6 + bar * 4 }}
          />
        ))}
      </span>
      <span className={showLabel ? 'text-[12px] font-medium text-on-surface-variant' : 'sr-only'}>{label} severity</span>
    </span>
  );
}
