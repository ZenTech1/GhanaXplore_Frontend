'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type Booking,
  directionsUrl,
  formatCedi,
  formatDate,
  formatTime,
  guestsLabel,
} from './bookingsData';

/* Deterministic QR-like pattern seeded from the booking code (placeholder, not scannable). */
function QrPattern({ seed, dimmed = false }: { seed: string; dimmed?: boolean }) {
  const size = 25;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const rand = () => {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      return ((h >>> 0) % 1000) / 1000;
    };
    const inFinder = (x: number, y: number) =>
      (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
    const out: [number, number][] = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (inFinder(x, y)) continue;
        if (x === 6 || y === 6) {
          if ((x + y) % 2 === 0) out.push([x, y]);
          continue;
        }
        if (rand() > 0.52) out.push([x, y]);
      }
    }
    return out;
  }, [seed]);

  const finder = (x: number, y: number) => (
    <g key={`f-${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} fill="currentColor" />
      <rect x={x + 1} y={y + 1} width={5} height={5} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} fill="currentColor" />
    </g>
  );

  return (
    <svg
      viewBox={`-1 -1 ${size + 2} ${size + 2}`}
      className={`h-full w-full text-ink transition-opacity duration-500 ${dimmed ? 'opacity-15' : ''}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Ticket QR code"
    >
      <rect x={-1} y={-1} width={size + 2} height={size + 2} fill="#fff" />
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" />
      ))}
      {finder(0, 0)}
      {finder(size - 7, 0)}
      {finder(0, size - 7)}
    </svg>
  );
}

const NOTCH = 14;
const topPaper = {
  background: `radial-gradient(circle at 0 100%, transparent ${NOTCH}px, #fff ${NOTCH + 0.5}px) bottom left / 51% 100% no-repeat,
    radial-gradient(circle at 100% 100%, transparent ${NOTCH}px, #fff ${NOTCH + 0.5}px) bottom right / 51% 100% no-repeat`,
};
const stubPaper = {
  background: `radial-gradient(circle at 0 0, transparent ${NOTCH}px, #fff ${NOTCH + 0.5}px) top left / 51% 100% no-repeat,
    radial-gradient(circle at 100% 0, transparent ${NOTCH}px, #fff ${NOTCH + 0.5}px) top right / 51% 100% no-repeat`,
};

export function TicketModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [onClose]);

  const isQueued = booking.status === 'queued';
  const isPending = booking.status === 'pending';
  const isUsed = booking.status === 'completed';
  const isVoid = booking.status === 'cancelled';
  const isServerBooking = booking.source === 'server';

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center" role="presentation">
      <div className="absolute inset-0 animate-fade-in bg-ink/60 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-title"
        className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[380px] animate-scale-in overflow-y-auto hide-scrollbar"
      >
        <div className="mb-3 flex items-center justify-between px-1 text-white">
          <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-white/70">{isServerBooking ? 'Booking details' : 'E-ticket'}</p>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close ticket"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="drop-shadow-[0_24px_40px_rgba(0,0,0,0.28)]">
          {/* Main ticket */}
          <div style={topPaper} className="rounded-t-3xl">
            <div className="relative h-32 overflow-hidden rounded-t-3xl bg-ink">
              {booking.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={booking.image} alt={booking.alt} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center bg-surface-container text-white/60" aria-hidden="true">
                  <span className="material-symbols-outlined text-[40px]">landscape</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" aria-hidden="true" />
              <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-secondary-fixed">{booking.region}</p>
                  <h2 id="ticket-title" className="mt-1 font-display text-[24px] font-medium leading-tight tracking-tight text-white">
                    {booking.title}
                  </h2>
                </div>
                <span className="kente-rule w-12 shrink-0 rounded-full" aria-hidden="true" />
              </div>
            </div>

            <div className="px-6 pb-7 pt-5">
              <p className="text-[14px] text-on-surface-variant">{booking.experience}</p>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-outline">Date</dt>
                  <dd className="mt-1 text-[15px] font-medium text-on-surface">{formatDate(booking.date)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-outline">Arrive by</dt>
                  <dd className="tabular mt-1 text-[15px] font-medium text-on-surface">{booking.time ? formatTime(booking.time) : 'To be confirmed'}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-outline">Guests</dt>
                  <dd className="mt-1 text-[15px] font-medium text-on-surface">{guestsLabel(booking)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-outline">Total paid</dt>
                  <dd className="tabular mt-1 text-[15px] font-medium text-on-surface">
                    {booking.total === null ? 'On sync' : formatCedi(booking.total)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-outline">Meeting point</dt>
                  <dd className="mt-1 text-[14px] leading-snug text-on-surface">{booking.meetingPoint}</dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Perforation */}
          <div className="bg-transparent px-[14px]" aria-hidden="true">
            <div className="h-0 border-t-2 border-dashed border-outline-variant" style={{ background: '#fff' }} />
          </div>

          {/* Stub */}
          <div style={stubPaper} className="rounded-b-3xl px-6 pb-6 pt-6">
            <div className="flex items-center gap-5">
              <div className="relative h-[120px] w-[120px] shrink-0 rounded-xl border border-outline-variant/70 p-2">
                {isServerBooking && booking.qrCodeToken ? (
                  <div className="flex h-full flex-col items-center justify-center bg-white p-2 text-center">
                    <span className="material-symbols-outlined text-[25px] text-primary" aria-hidden="true">qr_code_2</span>
                    <span className="mt-1 break-all font-mono text-[9px] leading-tight text-ink">{booking.qrCodeToken}</span>
                  </div>
                ) : isServerBooking ? (
                  <div className="flex h-full flex-col items-center justify-center bg-surface-container-low p-2 text-center text-on-surface-variant">
                    <span className="material-symbols-outlined text-[25px]" aria-hidden="true">hourglass_top</span>
                    <span className="mt-1 text-[10px] leading-tight">Ticket token issues after confirmation</span>
                  </div>
                ) : (
                  <QrPattern seed={booking.code} dimmed={isQueued || isVoid} />
                )}
                {!isServerBooking && (isQueued || isVoid) && (
                  <span className="absolute inset-0 flex items-center justify-center p-3 text-center text-[11px] font-medium leading-tight text-on-surface">
                    {isQueued ? 'Issued once synced' : 'Void'}
                  </span>
                )}
                {!isServerBooking && isUsed && (
                  <span className="absolute -right-2 -top-2 rotate-12 rounded-md border-2 border-primary bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                    Used
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-outline">Booking code</p>
                <p className="tabular mt-1 break-all font-mono text-[17px] font-semibold tracking-wide text-on-surface">{booking.code}</p>
                <p className="mt-3 text-[12.5px] leading-snug text-on-surface-variant">
                  {isQueued
                    ? 'Saved on this phone. We’ll send it to the operator the moment you’re back online.'
                    : isServerBooking && isPending
                      ? 'This booking is pending. Complete any outstanding payment and wait for the operator confirmation.'
                    : isPending
                      ? 'Waiting for the operator to confirm. Usually within a few hours.'
                      : isUsed
                        ? 'Scanned at the gate. Thanks for travelling with us.'
                        : isVoid
                          ? 'This booking was cancelled and can’t be scanned.'
                          : isServerBooking
                            ? 'Present the server-issued booking token to the operator.'
                            : 'Show this at the gate. Works without signal.'}
                </p>
              </div>
            </div>

            {!isVoid && !isUsed && (
              <div className="mt-6 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSaved(true)}
                  disabled={saved}
                  className="press inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[13px] font-medium text-white transition-colors duration-300 hover:bg-primary disabled:bg-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {saved ? 'check' : 'download'}
                  </span>
                  {saved ? 'Saved offline' : 'Save to phone'}
                </button>
                {booking.coords && (
                  <a
                    href={directionsUrl(booking.coords)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-white px-4 py-2.5 text-[13px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      near_me
                    </span>
                    Directions
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="mt-4 text-center text-[12px] text-white/60">
          {booking.operator} · {isServerBooking ? `Booking ${booking.status}` : booking.paidWith ?? 'Payment on sync'}
        </p>
      </div>
    </div>
  );
}
