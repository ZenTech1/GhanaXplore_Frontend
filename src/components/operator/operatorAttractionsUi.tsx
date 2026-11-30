'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Reveal } from '@/components/ui/Reveal';
import type { AttractionStatus } from './operatorAttractionData';

/* Small UI kit shared by the operator dashboard + attraction pages. */

export function Icon({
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

/** True one frame after mount — use to trigger CSS transitions (bars, progress). */
export function useMounted(delay = 0) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    let frame = 0;
    const timer = window.setTimeout(() => {
      frame = requestAnimationFrame(() => setMounted(true));
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [delay]);
  return mounted;
}

/** Closes a popover on outside pointer-down or Escape. */
export function useDismiss(ref: RefObject<HTMLElement>, open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, open, onClose]);
}

/* ------------------------------------------------------------------ */
/*  Toasts                                                             */
/* ------------------------------------------------------------------ */

export type ToastTone = 'success' | 'error' | 'info';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

export function useToast(duration = 4500) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const counter = useRef(0);

  const show = useCallback((message: string, tone: ToastTone = 'success') => {
    counter.current += 1;
    setToast({ id: counter.current, message, tone });
  }, []);
  const dismiss = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [toast, duration]);

  return { toast, show, dismiss };
}

const toastTone: Record<ToastTone, { icon: string; accent: string }> = {
  success: { icon: 'check_circle', accent: 'text-secondary-container' },
  error: { icon: 'error', accent: 'text-[#ffb4a9]' },
  info: { icon: 'info', accent: 'text-white/70' },
};

/** Render once at the top level of a page (never inside a transformed ancestor). */
export function Toast({
  toast,
  onDismiss,
  lifted = false,
}: {
  toast: ToastState | null;
  onDismiss: () => void;
  /** Raise the toast above a fixed bottom bar. */
  lifted?: boolean;
}) {
  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-4 z-[80] flex justify-end transition-[bottom] duration-500 ease-out-expo sm:left-auto sm:right-6 ${
        lifted ? 'bottom-24' : 'bottom-5'
      }`}
    >
      {toast && (
        <div
          key={toast.id}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          className="pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-2xl bg-ink py-3.5 pl-4 pr-2 text-[14px] text-white shadow-lift animate-slide-in-right sm:w-[380px]"
        >
          <Icon name={toastTone[toast.tone].icon} filled className={`mt-px text-[20px] ${toastTone[toast.tone].accent}`} />
          <p className="flex-1 leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="-my-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-white/25"
            style={{ animation: 'toast-timer 4.5s linear forwards' }}
          />
          <style>{'@keyframes toast-timer{from{transform:scaleX(1)}to{transform:scaleX(0)}}'}</style>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Pills, sparklines                                                  */
/* ------------------------------------------------------------------ */

export type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'clay';

const pillStyles: Record<PillTone, { wrap: string; dot: string }> = {
  success: { wrap: 'bg-primary/10 text-primary', dot: 'bg-primary' },
  warning: { wrap: 'bg-sunset-tint text-sunset', dot: 'bg-sunset' },
  danger: { wrap: 'bg-error/10 text-error', dot: 'bg-error' },
  neutral: { wrap: 'bg-surface-container text-on-surface-variant', dot: 'bg-outline' },
  clay: { wrap: 'bg-brown-tint text-brown', dot: 'bg-brown' },
};

export function Pill({ tone, children, className = '' }: { tone: PillTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${pillStyles[tone].wrap} ${className}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${pillStyles[tone].dot}`} />
      {children}
    </span>
  );
}

export const attractionStatusTone: Record<AttractionStatus, PillTone> = {
  Live: 'success',
  Pending: 'warning',
  Draft: 'neutral',
  Paused: 'clay',
};

export function attractionStatusLabel(status: AttractionStatus) {
  return status === 'Pending' ? 'In GTA review' : status;
}

/** Tiny line chart. `points` are raw values; scaled to the box. */
export function Sparkline({
  points,
  className = '',
  tone = 'primary',
  fill = true,
}: {
  points: number[];
  className?: string;
  tone?: 'primary' | 'error' | 'clay';
  fill?: boolean;
}) {
  const drawn = useMounted(150);
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const coords = points.map((value, index) => {
    const x = (index / (points.length - 1)) * 100;
    const y = 28 - ((value - min) / span) * 24;
    return [x, y] as const;
  });
  const line = coords.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  const area = `${line} L100,32 L0,32 Z`;
  const stroke = tone === 'error' ? 'stroke-error' : tone === 'clay' ? 'stroke-clay' : 'stroke-primary';
  const fillTone = tone === 'error' ? 'fill-error/10' : tone === 'clay' ? 'fill-clay/10' : 'fill-primary/10';
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true" className={className}>
      {fill && (
        <path
          d={area}
          className={`${fillTone} transition-opacity duration-1000 ${drawn ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      <path
        d={line}
        pathLength={1}
        vectorEffect="non-scaling-stroke"
        className={`fill-none ${stroke} transition-[stroke-dashoffset] duration-[1400ms] ease-out-expo`}
        style={{ strokeWidth: 1.75, strokeDasharray: 1, strokeDashoffset: drawn ? 0 : 1, strokeLinecap: 'round', strokeLinejoin: 'round' }}
      />
    </svg>
  );
}

/** Animated horizontal progress bar. */
export function Progress({ value, className = '', barClassName = 'bg-primary', delay = 0 }: { value: number; className?: string; barClassName?: string; delay?: number }) {
  const mounted = useMounted(delay);
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-surface-container ${className}`}>
      <div
        className={`h-full rounded-full transition-[width] duration-[1200ms] ease-out-expo ${barClassName}`}
        style={{ width: mounted ? `${Math.max(0, Math.min(100, value))}%` : '0%' }}
      />
    </div>
  );
}

/** <Reveal> wrapper that renders a labelled <section> (Reveal itself forwards no aria props). */
export function RevealSection({
  children,
  className = '',
  delay = 0,
  id,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  id?: string;
  labelledBy?: string;
}) {
  return (
    <Reveal delay={delay} className={className}>
      <section id={id} aria-labelledby={labelledBy} className="flex h-full flex-col">
        {children}
      </section>
    </Reveal>
  );
}

export const inputClass =
  'w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-[15px] text-on-surface placeholder:text-outline transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10';

export const btnPrimary =
  'press inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50';

export const btnSecondary =
  'press inline-flex items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30';

export const cardClass = 'rounded-2xl border border-outline-variant/75 bg-surface-container-lowest shadow-soft';
