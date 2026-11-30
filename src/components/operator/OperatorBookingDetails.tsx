'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { PageHeading, PortalShell } from '@/components/portal/PortalShell';
import { bookingStatusTone, type Booking, type BookingStatus } from '@/components/operator/operatorBookingData';

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function Icon({ name, className = '', filled = false }: { name: string; className?: string; filled?: boolean }) {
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

function formatDate(date: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('en-GB', options ?? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(`${date}T12:00:00`),
  );
}

function shiftDate(date: string, days: number) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function formatAmount(amount: number) {
  return `₵${amount.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

function StatusPill({ status, large = false }: { status: BookingStatus; large?: boolean }) {
  const tone = bookingStatusTone[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-body font-medium tracking-normal ${tone.pill} ${
        large ? 'px-3 py-1 text-[13px]' : 'px-2.5 py-1 text-[12px]'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {status}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Toast                                                              */
/* ------------------------------------------------------------------ */

function useToast() {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const show = useCallback((message: string) => setToast({ id: Date.now(), message }), []);
  const dismiss = useCallback(() => setToast(null), []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return { toast, show, dismiss };
}

function Toast({ toast, onDismiss }: { toast: { id: number; message: string } | null; onDismiss: () => void }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 print:hidden sm:bottom-6 sm:left-auto sm:right-6 sm:justify-end"
    >
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex w-full max-w-sm animate-slide-in-right items-center gap-3 rounded-xl bg-ink py-3 pl-4 pr-2 text-[14px] text-white shadow-lift"
        >
          <Icon name="check_circle" filled className="text-[20px] text-secondary-container" />
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Dialog                                                             */
/* ------------------------------------------------------------------ */

function Dialog({
  open,
  onClose,
  title,
  description,
  icon,
  danger = false,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  icon: string;
  danger?: boolean;
  children?: ReactNode;
  footer: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => {
      const target =
        panelRef.current?.querySelector<HTMLElement>('[data-autofocus]') ??
        panelRef.current?.querySelector<HTMLElement>('button, textarea, input');
      target?.focus();
    });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 print:hidden sm:items-center sm:p-6">
      <div onClick={onClose} className="absolute inset-0 animate-fade-in bg-ink/45 backdrop-blur-[2px]" aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-md animate-scale-in rounded-t-3xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-lift sm:rounded-2xl"
      >
        <div className="flex items-start gap-4">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              danger ? 'bg-error/10 text-error' : 'bg-primary/10 text-primary'
            }`}
          >
            <Icon name={icon} className="text-[22px]" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-display text-[22px] font-medium leading-tight tracking-tight text-on-surface">
              {title}
            </h2>
            {description && <div className="mt-1.5 text-[14px] leading-relaxed text-on-surface-variant">{description}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="-mr-2 -mt-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>
        {children && <div className="mt-5">{children}</div>}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Ticket QR (decorative)                                             */
/* ------------------------------------------------------------------ */

function BookingQrPreview({ seed }: { seed: string }) {
  const salt = seed.split('').reduce((total, char) => total + char.charCodeAt(0), 0);
  return (
    <div
      role="img"
      aria-label="Decorative booking QR preview; scanning is unavailable in this demo"
      className="grid h-[112px] w-[112px] shrink-0 grid-cols-12 grid-rows-12 gap-[2px] rounded-lg bg-white p-2 ring-1 ring-outline-variant/70"
    >
      {Array.from({ length: 144 }, (_, index) => {
        const row = Math.floor(index / 12);
        const column = index % 12;
        // Finder squares: a solid 4×4 outline in three corners.
        const inFinder = (r: number, c: number) => r === 0 || r === 3 || c === 0 || c === 3;
        const finder =
          (row < 4 && column < 4 && inFinder(row, column)) ||
          (row < 4 && column > 7 && inFinder(row, column - 8)) ||
          (row > 7 && column < 4 && inFinder(row - 8, column));
        const isFinderZone = (row < 4 && column < 4) || (row < 4 && column > 7) || (row > 7 && column < 4);
        const pattern = !isFinderZone && (row * 7 + column * 11 + row * column + salt) % 5 < 2;
        return <span key={index} className={`rounded-[1px] ${finder || pattern ? 'bg-ink' : ''}`} />;
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Timeline                                                           */
/* ------------------------------------------------------------------ */

interface TimelineEvent {
  id: string;
  title: string;
  detail?: string;
  when: string;
  tone: 'done' | 'pending' | 'danger';
}

function initialTimeline(booking: Booking): TimelineEvent[] {
  const created = shiftDate(booking.date, -6);
  const short = (date: string) => formatDate(date, { day: 'numeric', month: 'short' });
  const events: TimelineEvent[] = [
    {
      id: 'created',
      title: 'Booking placed',
      detail: `${booking.guests} ${booking.guests === 1 ? 'ticket' : 'tickets'} for ${booking.experience}, via the GhanaXplore app`,
      when: `${short(created)}, 7:42 PM`,
      tone: 'done',
    },
  ];

  if (booking.paymentMethod === 'Pending payment') {
    events.push({ id: 'payment', title: 'Awaiting payment', detail: 'MoMo prompt sent to guest', when: `${short(created)}, 7:43 PM`, tone: 'pending' });
    return events;
  }

  events.push({
    id: 'payment',
    title: 'Payment received',
    detail: `${formatAmount(booking.amount)} · ${booking.paymentMethod === 'Refunded' ? 'Paid via MoMo' : booking.paymentMethod}`,
    when: `${short(created)}, 7:44 PM`,
    tone: 'done',
  });

  if (booking.status === 'Cancelled') {
    events.push({ id: 'cancelled', title: 'Cancelled by guest', detail: 'Change of travel plans', when: `${short(shiftDate(booking.date, -2))}, 9:10 AM`, tone: 'danger' });
    if (booking.paymentMethod === 'Refunded') {
      events.push({ id: 'refund', title: 'Refund issued', detail: `${formatAmount(booking.amount)} returned to original payment method`, when: `${short(shiftDate(booking.date, -2))}, 11:25 AM`, tone: 'done' });
    }
    return events;
  }

  events.push({ id: 'confirmed', title: 'Confirmed', detail: 'Auto-confirmed — slot available', when: `${short(created)}, 7:44 PM`, tone: 'done' });
  events.push({ id: 'reminder', title: 'Reminder sent', detail: 'SMS and email, 24 hours before visit', when: `${short(shiftDate(booking.date, -1))}, ${formatTime(booking.time)}`, tone: 'done' });

  if (booking.status === 'Checked In' || booking.status === 'Completed') {
    events.push({ id: 'checkin', title: 'Checked in at the gate', detail: 'Ticket scanned by front desk', when: `${short(booking.date)}, ${formatTime(booking.time)}`, tone: 'done' });
  }
  if (booking.status === 'Completed') {
    events.push({ id: 'completed', title: 'Visit completed', detail: 'Review request sent to guest', when: `${short(booking.date)}, 3:30 PM`, tone: 'done' });
  }
  return events;
}

function Timeline({ events }: { events: TimelineEvent[] }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <ol className="relative">
      <span
        aria-hidden="true"
        className="absolute bottom-3 left-[7px] top-3 w-px origin-top bg-outline-variant transition-transform duration-1000 ease-out-expo"
        style={{ transform: mounted ? 'scaleY(1)' : 'scaleY(0)' }}
      />
      {events.map((event, index) => {
        const latest = index === events.length - 1;
        const dotTone =
          event.tone === 'danger' ? 'bg-error' : event.tone === 'pending' ? 'bg-secondary-container' : latest ? 'bg-primary' : 'bg-primary/60';
        return (
          <li
            key={event.id}
            className="relative flex gap-4 pb-6 last:pb-0 animate-fade-up"
            style={{ animationDelay: `${120 + index * 90}ms` }}
          >
            <span className="relative mt-1 flex h-[15px] w-[15px] shrink-0 items-center justify-center">
              {latest && <span className={`absolute inset-0 animate-ping rounded-full opacity-40 ${dotTone}`} />}
              <span
                className={`relative h-[15px] w-[15px] animate-scale-in rounded-full ring-4 ring-surface-container-lowest ${dotTone}`}
                style={{ animationDelay: `${200 + index * 90}ms` }}
              />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className={`text-[14px] font-medium ${event.tone === 'danger' ? 'text-error' : 'text-on-surface'}`}>{event.title}</p>
                <p className="tabular text-[12px] text-outline">{event.when}</p>
              </div>
              {event.detail && <p className="mt-0.5 text-[13px] text-on-surface-variant">{event.detail}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

type PendingAction = 'confirm' | 'cancel' | 'refund' | null;

export function OperatorBookingDetails({ booking }: { booking: Booking }) {
  const [status, setStatus] = useState<BookingStatus>(booking.status);
  const [paymentMethod, setPaymentMethod] = useState(booking.paymentMethod);
  const [events, setEvents] = useState<TimelineEvent[]>(() => initialTimeline(booking));
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [messageOpen, setMessageOpen] = useState(false);
  const [message, setMessage] = useState('');
  const { toast, show, dismiss } = useToast();

  const isPaid = paymentMethod.startsWith('Paid');
  const canConfirm = status === 'Pending';
  const canCheckIn = status === 'Confirmed';
  const canCancel = status === 'Pending' || status === 'Confirmed';
  const canRefund = status === 'Cancelled' && isPaid;
  const firstName = booking.guest.split(' ')[0];
  const telHref = `tel:${booking.phone.replace(/[^\d+]/g, '')}`;

  const closeAction = useCallback(() => setPendingAction(null), []);
  const closeMessage = useCallback(() => setMessageOpen(false), []);

  function log(title: string, detail: string, tone: TimelineEvent['tone'] = 'done') {
    setEvents((current) => [...current, { id: `${title}-${Date.now()}`, title, detail, when: 'Just now', tone }]);
  }

  function checkInGuest() {
    if (!canCheckIn) return;
    setStatus('Checked In');
    log('Checked in at the gate', 'Checked in manually by Kwame Mensah');
    show(`${booking.guest} has been checked in.`);
  }

  function runPendingAction() {
    if (pendingAction === 'confirm' && canConfirm) {
      setStatus('Confirmed');
      log('Confirmed', 'Confirmed manually by Kwame Mensah');
      show(`Booking #${booking.id} confirmed. ${firstName} will get an SMS.`);
    }
    if (pendingAction === 'cancel' && canCancel) {
      setStatus('Cancelled');
      log('Cancelled by operator', 'Cancelled in this demo', 'danger');
      show('Booking cancelled in this demo.');
    }
    if (pendingAction === 'refund' && canRefund) {
      setPaymentMethod('Refunded');
      log('Refund issued', `${formatAmount(booking.amount)} returned to original payment method`);
      show(`${formatAmount(booking.amount)} refund issued to ${firstName}.`);
    }
    setPendingAction(null);
  }

  function sendMessage() {
    if (!message.trim()) return;
    log('Message sent to guest', message.trim().length > 80 ? `${message.trim().slice(0, 80)}…` : message.trim());
    show(`Message sent to ${firstName}.`);
    setMessage('');
    setMessageOpen(false);
  }

  /* Primary action depends on the current status. */
  const primary: { label: string; icon: string; onClick?: () => void; tone: 'primary' | 'gold' | 'disabled' | 'danger' } = canConfirm
    ? { label: 'Confirm booking', icon: 'task_alt', onClick: () => setPendingAction('confirm'), tone: 'primary' }
    : canCheckIn
      ? { label: 'Check in guest', icon: 'how_to_reg', onClick: checkInGuest, tone: 'gold' }
      : canRefund
        ? { label: 'Issue refund', icon: 'currency_exchange', onClick: () => setPendingAction('refund'), tone: 'danger' }
        : status === 'Checked In'
          ? { label: 'Guest checked in', icon: 'verified', tone: 'disabled' }
          : status === 'Completed'
            ? { label: 'Visit completed', icon: 'done_all', tone: 'disabled' }
            : { label: paymentMethod === 'Refunded' ? 'Cancelled · refunded' : 'Booking cancelled', icon: 'block', tone: 'disabled' };

  const primaryClass = {
    primary: 'bg-primary text-on-primary hover:bg-primary-container',
    gold: 'bg-secondary-container text-on-secondary-container hover:brightness-95',
    danger: 'bg-ink text-white hover:bg-error',
    disabled: 'cursor-not-allowed bg-surface-container text-on-surface-variant',
  }[primary.tone];

  const primaryButton = (extra = '') => (
    <button
      type="button"
      onClick={primary.onClick}
      disabled={primary.tone === 'disabled'}
      className={`press flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14px] font-semibold transition-all ${primaryClass} ${extra}`}
    >
      <Icon name={primary.icon} filled={primary.tone === 'disabled'} className="text-[20px]" />
      {primary.label}
    </button>
  );

  const secondaryBtn =
    'press flex items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30';

  const perGuest = booking.basePrice / booking.guests;

  return (
    <PortalShell
      portal="operator"
      breadcrumbs={[{ label: 'Bookings', href: '/operator/bookings' }, { label: `#${booking.id}` }]}
    >
      <Link
        href="/operator/bookings"
        className="group mb-4 inline-flex items-center gap-1 text-[13px] font-medium text-on-surface-variant transition-colors hover:text-primary print:hidden lg:hidden"
      >
        <Icon name="arrow_back" className="text-[18px] transition-transform group-hover:-translate-x-0.5" />
        All bookings
      </Link>

      <PageHeading
        eyebrow="Booking"
        title={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="tabular">#{booking.id}</span>
            <StatusPill status={status} large />
          </span>
        }
        description={
          <>
            {booking.experience} at {booking.attraction} ·{' '}
            {formatDate(booking.date, { weekday: 'long', day: 'numeric', month: 'long' })}, {formatTime(booking.time)}
          </>
        }
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <button type="button" onClick={() => window.print()} className={secondaryBtn}>
              <Icon name="print" className="text-[18px]" />
              Print
            </button>
            <button type="button" onClick={() => show('Rescheduling is not connected in this demo.')} className={secondaryBtn}>
              <Icon name="event_repeat" className="text-[18px]" />
              Reschedule
            </button>
            <button
              type="button"
              onClick={() => setMessageOpen(true)}
              className="press flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary"
            >
              <Icon name="chat" className="text-[18px]" />
              Message {firstName}
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 pb-24 sm:pb-0 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Ticket */}
          <article
            aria-labelledby="ticket-title"
            className="relative animate-fade-up overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest shadow-soft"
            style={{ animationDelay: '100ms' }}
          >
            <div className="kente-rule" aria-hidden="true" />
            <div className="p-5 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="eyebrow text-primary">E-ticket · {booking.region}</p>
                  <h2 id="ticket-title" className="mt-3 font-display text-[28px] font-medium leading-[1.1] tracking-tight text-on-surface sm:text-[34px]">
                    {booking.experience}
                  </h2>
                  <p className="mt-1 text-[15px] text-on-surface-variant">{booking.attraction}</p>
                </div>
                <span className="hidden shrink-0 rounded-full border border-outline-variant/70 px-3 py-1 text-[12px] font-medium text-on-surface-variant sm:inline-flex">
                  Eco-adventure
                </span>
              </div>

              <dl className="mt-6 grid grid-cols-2 border-y border-outline-variant/60 sm:grid-cols-4">
                {[
                  { label: 'Date', value: formatDate(booking.date, { weekday: 'short', day: 'numeric', month: 'short' }), sub: formatDate(booking.date, { year: 'numeric' }) },
                  { label: 'Slot', value: formatTime(booking.time), sub: 'Arrive 15 min early' },
                  { label: 'Party', value: `${booking.guests} ${booking.guests === 1 ? 'guest' : 'guests'}`, sub: booking.guestBreakdown },
                  { label: 'Meeting point', value: 'Visitor centre', sub: null },
                ].map((item, index) => (
                  <div
                    key={item.label}
                    className={`py-4 ${index % 2 === 1 ? 'border-l border-outline-variant/60 pl-4' : 'pr-4'} ${
                      index >= 2 ? 'border-t border-outline-variant/60 sm:border-t-0' : ''
                    } ${index === 2 ? 'sm:border-l sm:pl-4' : ''} ${index > 0 ? 'sm:pl-4' : ''}`}
                  >
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-outline">{item.label}</dt>
                    <dd className="mt-1 text-[15px] font-medium text-on-surface">{item.value}</dd>
                    {item.sub ? (
                      <dd className="mt-0.5 text-[12px] text-on-surface-variant">{item.sub}</dd>
                    ) : (
                      <dd className="mt-0.5">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.attraction)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="link-underline text-[12px] font-medium text-primary"
                        >
                          Get directions
                        </a>
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            </div>

            {/* Perforation */}
            <div className="relative" aria-hidden="true">
              <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border border-outline-variant/70 bg-background" />
              <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border border-outline-variant/70 bg-background" />
              <div className="mx-5 border-t-2 border-dashed border-outline-variant/80 sm:mx-7" />
            </div>

            {/* Stub */}
            <div className="flex flex-col gap-5 bg-surface-container-low/50 p-5 sm:flex-row sm:items-center sm:p-7">
              <BookingQrPreview seed={booking.id} />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-outline">Booking reference</p>
                <p className="tabular mt-1 font-display text-[26px] font-medium tracking-tight text-on-surface">{booking.id}</p>
                <p className="mt-1 text-[13px] text-on-surface-variant">
                  Demo ticket preview — guests show this at the {booking.attraction.split(' ')[0]} gate.
                </p>
              </div>
              <div className="hidden print:hidden sm:block">{primaryButton('min-w-[12rem]')}</div>
            </div>
          </article>

          {/* Guest note */}
          <section
            aria-labelledby="guest-note-title"
            className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-7"
            style={{ animationDelay: '160ms' }}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="guest-note-title" className="text-[15px] font-semibold text-on-surface">
                Note from {firstName}
              </h2>
              <span className="text-[12px] text-outline">Added at checkout</span>
            </div>
            <blockquote className="mt-4 border-l-2 border-clay/70 pl-4 font-display text-[18px] italic leading-relaxed text-on-surface-variant">
              {booking.guestRequest}
            </blockquote>
          </section>

          {/* Timeline */}
          <section
            aria-labelledby="timeline-title"
            className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-7"
            style={{ animationDelay: '220ms' }}
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 id="timeline-title" className="text-[15px] font-semibold text-on-surface">
                  Activity
                </h2>
                <p className="text-[13px] text-on-surface-variant">Everything that has happened on this booking</p>
              </div>
              <span className="tabular rounded-full bg-surface-container px-2.5 py-1 text-[12px] text-on-surface-variant">
                {events.length} events
              </span>
            </div>
            <Timeline events={events} />
          </section>
        </div>

        {/* Right column */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-4">
          {/* Actions */}
          <section
            aria-labelledby="actions-title"
            className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5 print:hidden"
            style={{ animationDelay: '140ms' }}
          >
            <h2 id="actions-title" className="text-[15px] font-semibold text-on-surface">
              Actions
            </h2>
            <p className="mb-4 text-[13px] text-on-surface-variant">
              {canConfirm
                ? `${firstName} is waiting on you — confirm to lock the slot.`
                : canCheckIn
                  ? 'Ready for arrival. Check the party in at the gate.'
                  : canRefund
                    ? 'Cancelled but still paid — issue the refund.'
                    : 'Nothing needs your attention right now.'}
            </p>
            {primaryButton('w-full')}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setMessageOpen(true)} className={secondaryBtn}>
                <Icon name="chat" className="text-[18px]" />
                Message
              </button>
              <button
                type="button"
                onClick={() => show(`Booking #${booking.id} link copied to share.`)}
                className={secondaryBtn}
              >
                <Icon name="ios_share" className="text-[18px]" />
                Share
              </button>
            </div>
            {canCancel && (
              <button
                type="button"
                onClick={() => setPendingAction('cancel')}
                className="mt-4 w-full rounded-xl py-2 text-[13px] font-medium text-error transition-colors hover:bg-error/5"
              >
                Cancel this booking
              </button>
            )}
          </section>

          {/* Guest */}
          <section
            aria-labelledby="guest-title"
            className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5"
            style={{ animationDelay: '200ms' }}
          >
            <div className="flex items-center gap-3.5">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold ${booking.avatarClass}`}>
                {booking.initials}
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="guest-title" className="truncate text-[16px] font-semibold text-on-surface">
                  {booking.guest}
                </h2>
                <p className="flex items-center gap-1 text-[13px] text-on-surface-variant">
                  <Icon name="workspace_premium" filled className="text-[15px] text-secondary" />
                  {booking.memberTier} · {ordinal(booking.visitCount)} visit
                </p>
              </div>
            </div>
            <dl className="mt-5 divide-y divide-outline-variant/50 border-t border-outline-variant/50 text-[14px]">
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-on-surface-variant">Email</dt>
                <dd className="min-w-0 truncate">
                  <a href={`mailto:${booking.email}`} className="link-underline text-on-surface">
                    {booking.email}
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-on-surface-variant">Phone</dt>
                <dd className="tabular">
                  <a href={telHref} className="link-underline text-on-surface">
                    {booking.phone}
                  </a>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-on-surface-variant">Home region</dt>
                <dd className="text-on-surface">{booking.region}</dd>
              </div>
            </dl>
            <div className="mt-2 grid grid-cols-2 gap-2 print:hidden">
              <a href={telHref} className={secondaryBtn}>
                <Icon name="call" className="text-[18px]" />
                Call
              </a>
              <a href={`mailto:${booking.email}`} className={secondaryBtn}>
                <Icon name="mail" className="text-[18px]" />
                Email
              </a>
            </div>
          </section>

          {/* Payment */}
          <section
            aria-labelledby="payment-title"
            className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5"
            style={{ animationDelay: '260ms' }}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="payment-title" className="text-[15px] font-semibold text-on-surface">
                Payment
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${
                  paymentMethod === 'Refunded'
                    ? 'bg-surface-container text-on-surface-variant'
                    : isPaid
                      ? 'bg-primary/10 text-primary'
                      : 'bg-secondary-container/25 text-on-secondary-container'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${paymentMethod === 'Refunded' ? 'bg-outline' : isPaid ? 'bg-primary' : 'bg-secondary-container'}`}
                />
                {paymentMethod === 'Refunded' ? 'Refunded' : isPaid ? 'Paid' : 'Unpaid'}
              </span>
            </div>
            <dl className="tabular space-y-2.5 text-[14px]">
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-variant">
                  Tickets <span className="text-outline">· {formatAmount(perGuest)} × {booking.guests}</span>
                </dt>
                <dd className="whitespace-nowrap text-on-surface">{formatAmount(booking.basePrice)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-variant">Regional tourism levy</dt>
                <dd className="whitespace-nowrap text-on-surface">{formatAmount(booking.tourismLevy)}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-dashed border-outline-variant pt-3 text-[15px] font-semibold">
                <dt className="text-on-surface">Total</dt>
                <dd className={`whitespace-nowrap ${paymentMethod === 'Refunded' ? 'text-outline line-through' : 'text-on-surface'}`}>
                  {formatAmount(booking.amount)}
                </dd>
              </div>
              {paymentMethod === 'Refunded' && (
                <div className="flex justify-between gap-3 text-[14px] animate-fade-in">
                  <dt className="text-on-surface-variant">Refunded</dt>
                  <dd className="whitespace-nowrap font-medium text-error">−{formatAmount(booking.amount)}</dd>
                </div>
              )}
            </dl>
            <div className="mt-4 flex items-center gap-3 rounded-xl bg-surface-container-low px-3.5 py-3">
              <Icon name="account_balance_wallet" className="text-[20px] text-on-surface-variant" />
              <p className="min-w-0 flex-1 truncate text-[13px] text-on-surface">{paymentMethod}</p>
              <Icon
                name={paymentMethod === 'Pending payment' ? 'schedule' : 'verified_user'}
                className={`text-[18px] ${paymentMethod === 'Pending payment' ? 'text-secondary' : 'text-primary'}`}
              />
            </div>
          </section>
        </aside>
      </div>

      {/* Mobile action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/60 bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl print:hidden sm:hidden">
        <div className="flex items-center gap-2">
          {primaryButton('flex-1')}
          <button
            type="button"
            onClick={() => setMessageOpen(true)}
            aria-label={`Message ${firstName}`}
            className="press flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface"
          >
            <Icon name="chat" className="text-[20px]" />
          </button>
        </div>
      </div>

      {/* Confirm dialogs */}
      <Dialog
        open={pendingAction !== null}
        onClose={closeAction}
        icon={pendingAction === 'confirm' ? 'task_alt' : pendingAction === 'refund' ? 'currency_exchange' : 'event_busy'}
        danger={pendingAction !== 'confirm'}
        title={
          pendingAction === 'confirm'
            ? `Confirm ${firstName}'s booking?`
            : pendingAction === 'refund'
              ? `Refund ${formatAmount(booking.amount)}?`
              : `Cancel booking #${booking.id}?`
        }
        description={
          pendingAction === 'confirm'
            ? `${booking.guests} ${booking.guests === 1 ? 'place' : 'places'} on ${booking.experience}, ${formatDate(booking.date, { day: 'numeric', month: 'short' })} at ${formatTime(booking.time)}. ${firstName} gets an SMS straight away.`
            : pendingAction === 'refund'
              ? `The full amount goes back to the original payment method. MoMo refunds usually land within 24 hours.`
              : `${booking.guest} will be notified and the slot released. ${isPaid ? 'You can issue the refund afterwards.' : ''} This is a demo — nothing is sent.`
        }
        footer={
          <>
            <button type="button" onClick={closeAction} className={secondaryBtn}>
              {pendingAction === 'cancel' ? 'Keep booking' : 'Not now'}
            </button>
            <button
              type="button"
              data-autofocus
              onClick={runPendingAction}
              className={`press rounded-xl px-5 py-2.5 text-[14px] font-semibold transition-colors ${
                pendingAction === 'confirm' ? 'bg-primary text-on-primary hover:bg-primary-container' : 'bg-error text-white hover:bg-error/90'
              }`}
            >
              {pendingAction === 'confirm' ? 'Confirm booking' : pendingAction === 'refund' ? 'Issue refund' : 'Cancel booking'}
            </button>
          </>
        }
      />

      <Dialog
        open={messageOpen}
        onClose={closeMessage}
        icon="chat"
        title={`Message ${firstName}`}
        description={`Sent by SMS to ${booking.phone} and by email.`}
        footer={
          <>
            <button type="button" onClick={closeMessage} className={secondaryBtn}>
              Discard
            </button>
            <button
              type="button"
              onClick={sendMessage}
              disabled={!message.trim()}
              className="press rounded-xl bg-ink px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-primary disabled:pointer-events-none disabled:opacity-40"
            >
              Send message
            </button>
          </>
        }
      >
        <label htmlFor="guest-message" className="sr-only">
          Message
        </label>
        <textarea
          id="guest-message"
          data-autofocus
          rows={4}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={`Akwaaba ${firstName}! Your guide will meet you at the visitor centre at ${formatTime(booking.time)}…`}
          className="w-full resize-none rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-[15px] transition placeholder:text-outline focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {['Running 15 minutes late?', 'Bring water and good shoes', 'Weather update'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setMessage(preset)}
              className="rounded-full border border-outline-variant/70 px-3 py-1 text-[12px] text-on-surface-variant transition-colors hover:border-primary hover:text-primary"
            >
              {preset}
            </button>
          ))}
        </div>
      </Dialog>

      <Toast toast={toast} onDismiss={dismiss} />
    </PortalShell>
  );
}
