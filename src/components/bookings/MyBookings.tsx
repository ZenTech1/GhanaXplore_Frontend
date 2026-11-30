'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { Reveal } from '@/components/ui/Reveal';
import { useLocaleHref } from '@/components/home/useLocaleHref';
import { attractionsApi, type ApiAttraction } from '@/lib/api/attractions';
import { bookingsApi, paymentsApi, type ApiBooking } from '@/lib/api/bookings';
import { getApiErrorMessage } from '@/lib/api/client';
import { getAccessToken } from '@/lib/auth/session';
import {
  ATTRACTION_LOOKUP,
  FALLBACK_IMAGE,
  type Booking,
  type BookingStatus,
  type BookingTab,
  directionsUrl,
  formatCedi,
  formatDate,
  formatTime,
  guestsLabel,
  parseDate,
  tabFor,
} from './bookingsData';
import { TicketModal } from './TicketModal';

const TABS: { id: BookingTab; label: string }[] = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

const STATUS: Record<BookingStatus, { label: string; cls: string; dot: string }> = {
  confirmed: { label: 'Confirmed', cls: 'bg-primary/10 text-primary', dot: 'bg-primary' },
  pending: { label: 'Awaiting operator', cls: 'bg-sunset-tint text-sunset', dot: 'bg-sunset' },
  queued: { label: 'Waiting to sync', cls: 'bg-ocean-tint text-ocean', dot: 'bg-ocean' },
  completed: { label: 'Completed', cls: 'bg-brown-tint text-brown', dot: 'bg-brown' },
  cancelled: { label: 'Cancelled', cls: 'bg-error/10 text-error', dot: 'bg-error' },
};

const EMPTY: Record<BookingTab, { title: string; body: string }> = {
  upcoming: {
    title: 'Nothing on the calendar yet.',
    body: 'Kakum at sunrise, Cape Coast by noon, Busua for the evening swell. Your next trip starts with a single ticket.',
  },
  past: {
    title: 'No past trips — yet.',
    body: 'Once you’ve walked the canopy or watched the boats come in at Jamestown, your trips will be kept here.',
  },
  cancelled: {
    title: 'Nothing cancelled. Good sign.',
    body: 'If plans change, cancelled bookings and their refunds will show up here.',
  },
};

const daysUntil = (iso: string, now: Date) => {
  const [y, m, d] = iso.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
};

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function mapApiBooking(booking: ApiBooking, attraction?: ApiAttraction): Booking {
  const coordinates = attraction?.gps_latitude !== null && attraction?.gps_latitude !== undefined
    && attraction?.gps_longitude !== null && attraction?.gps_longitude !== undefined
    ? [attraction.gps_latitude, attraction.gps_longitude] as [number, number]
    : null;
  const place = attraction?.location ?? attraction?.district ?? '';

  return {
    id: booking.id,
    code: booking.booking_reference,
    title: attraction?.name ?? 'Attraction details unavailable',
    experience: booking.notes || 'Attraction visit',
    operator: 'GhanaXplore booking',
    region: attraction?.region ?? 'Ghana',
    place,
    image: attraction?.images[0] ?? null,
    alt: attraction?.name ?? 'Ghana attraction',
    date: booking.visit_date.slice(0, 10),
    time: null,
    duration: '—',
    adults: booking.party_size,
    children: 0,
    total: booking.total_amount_ghs,
    status: booking.status,
    meetingPoint: place || attraction?.region || 'Confirm the meeting point with the operator.',
    coords: coordinates,
    source: 'server',
    qrCodeToken: booking.qr_code_token,
  };
}

/* ---------- small pieces ---------- */

function StatusPill({ status, syncError }: { status: BookingStatus; syncError?: string }) {
  const s = syncError
    ? { label: 'Sync needs attention', cls: 'bg-error/10 text-error', dot: 'bg-error' }
    : STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {s.label}
    </span>
  );
}

function DateBlock({ iso, time, muted }: { iso: string; time: string | null; muted?: boolean }) {
  const p = parseDate(iso);
  return (
    <div
      className={`flex w-[72px] shrink-0 flex-col items-center justify-center rounded-2xl border py-3 text-center ${
        muted ? 'border-outline-variant/60 bg-surface-container-low' : 'border-brown/20 bg-sand/40'
      }`}
    >
      <span className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${muted ? 'text-outline' : 'text-sunset'}`}>{p.month}</span>
      <span className={`tabular font-display text-[30px] font-medium leading-none tracking-tight ${muted ? 'text-on-surface-variant' : 'text-ink'}`}>
        {p.day}
      </span>
      <span className="mt-1 text-[11px] text-on-surface-variant">{p.weekday}</span>
      <span className="tabular mt-2 border-t border-outline-variant/60 pt-1.5 text-[11px] font-medium text-brown">
        {time ? formatTime(time) : 'Time TBD'}
      </span>
    </div>
  );
}

/* ---------- main ---------- */

export function MyBookings() {
  const href = useLocaleHref();
  const isOnline = useOnlineStatus();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [deviceQueue, setDeviceQueue] = useState<Booking[]>([]);
  const [tab, setTab] = useState<BookingTab>('upcoming');
  const [ticket, setTicket] = useState<Booking | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [requiresLogin, setRequiresLogin] = useState(false);

  useEffect(() => setNow(new Date()), []);

  const loadBookings = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setRequiresLogin(true);
      setBookings([]);
      setBookingsLoading(false);
      return;
    }

    setRequiresLogin(false);
    setBookingsLoading(true);
    setBookingsError(null);
    try {
      const response = await bookingsApi.list(token);
      const attractionIds = [...new Set(response.items.map((booking) => booking.attraction_id).filter((id): id is string => !!id))];
      const details = await Promise.allSettled(attractionIds.map((id) => attractionsApi.getById(id)));
      const byId: Record<string, ApiAttraction> = {};
      details.forEach((result, index) => {
        if (result.status === 'fulfilled') byId[attractionIds[index]] = result.value;
      });

      if (details.some((result) => result.status === 'rejected')) {
        setBookingsError('Some attraction details could not be loaded. Booking details are still available.');
      }
      setBookings(response.items.map((booking) => mapApiBooking(
        booking,
        booking.attraction_id ? byId[booking.attraction_id] : undefined,
      )));
    } catch (error) {
      setBookingsError(getApiErrorMessage(error, 'Could not load your bookings.'));
      setBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  /* Read any real bookings queued in IndexedDB while offline (FR-16). */
  const loadDeviceQueue = useCallback(async () => {
    try {
      const { getPendingBookings } = await import('@/lib/offline/db');
      const queued = await getPendingBookings();
      setDeviceQueue(
        queued.map((q) => {
          const meta = (q.attractionId && ATTRACTION_LOOKUP[q.attractionId]) || null;
          return {
            id: `device-${q.localId}`,
            code: `LOCAL-${q.localId.slice(0, 6).toUpperCase()}`,
            title: meta?.title ?? 'Offline booking',
            experience: q.packageId ? `Package ${q.packageId}` : 'Booked without signal',
            operator: 'Pending operator assignment',
            region: meta?.region ?? 'Ghana',
            place: meta?.place ?? '',
            image: meta?.image ?? FALLBACK_IMAGE,
            alt: meta?.alt ?? 'Ghana landscape',
            date: q.visitDate.slice(0, 10),
            time: '09:00',
            duration: '—',
            adults: q.partySize,
            children: 0,
            total: null,
            status: 'queued' as const,
            meetingPoint: 'Confirmed once the booking syncs',
            coords: meta?.coords ?? [5.6037, -0.187],
            source: 'device' as const,
            syncError: q.syncError,
          };
        }),
      );
    } catch (error) {
      setToast({ id: Date.now(), text: getApiErrorMessage(error, 'Offline bookings could not be read on this device.') });
    }
  }, []);

  useEffect(() => {
    void loadDeviceQueue();
  }, [loadDeviceQueue, isOnline]);

  useEffect(() => {
    let active = true;
    const initialize = async () => {
      const token = getAccessToken();
      const url = new URL(window.location.href);
      const paymentReturn = url.searchParams.get('payment_return') === '1';
      const bookingId = url.searchParams.get('booking_id');

      if (paymentReturn && bookingId && token) {
        try {
          const payment = await paymentsApi.verify(bookingId, token);
          if (active) {
            setToast({
              id: Date.now(),
              text: payment.status === 'completed'
                ? 'Payment verified and your booking is confirmed.'
                : `Payment status: ${payment.status}. Refresh bookings to check for updates.`,
            });
          }
        } catch (error) {
          if (active) setToast({ id: Date.now(), text: getApiErrorMessage(error, 'Payment verification could not be completed.') });
        } finally {
          url.searchParams.delete('payment_return');
          url.searchParams.delete('booking_id');
          window.history.replaceState({}, '', url.toString());
        }
      }

      if (active) await loadBookings();
    };

    void initialize();
    return () => {
      active = false;
    };
  }, [loadBookings]);

  useEffect(() => {
    const refreshBookings = () => {
      void loadDeviceQueue();
      void loadBookings();
    };
    const showSyncError = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      setToast({ id: Date.now(), text: message || 'Offline bookings could not be synced.' });
    };
    window.addEventListener('ghx:bookings-synced', refreshBookings);
    window.addEventListener('ghx:booking-sync-error', showSyncError);
    return () => {
      window.removeEventListener('ghx:bookings-synced', refreshBookings);
      window.removeEventListener('ghx:booking-sync-error', showSyncError);
    };
  }, [loadBookings, loadDeviceQueue]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const all = useMemo(() => [...deviceQueue, ...bookings], [deviceQueue, bookings]);

  const grouped = useMemo(() => {
    const g: Record<BookingTab, Booking[]> = { upcoming: [], past: [], cancelled: [] };
    for (const b of all) g[tabFor(b.status)].push(b);
    g.upcoming.sort((a, b) => a.date.localeCompare(b.date));
    g.past.sort((a, b) => b.date.localeCompare(a.date));
    g.cancelled.sort((a, b) => (b.cancelledOn ?? b.date).localeCompare(a.cancelledOn ?? a.date));
    return g;
  }, [all]);

  const queuedCount = all.filter((b) => b.status === 'queued').length;
  const failedQueueCount = deviceQueue.filter((b) => Boolean(b.syncError)).length;
  const nextTrip = grouped.upcoming.find((b) => b.status !== 'queued') ?? grouped.upcoming[0];
  const nextIn = nextTrip && now ? daysUntil(nextTrip.date, now) : null;
  const spentThisYear = all
    .filter((b) => (b.status === 'confirmed' || b.status === 'completed') && b.total !== null && b.date.startsWith(String(now?.getFullYear() ?? 2026)))
    .reduce((sum, b) => sum + (b.total ?? 0), 0);

  /* ---------- sliding tab indicator ---------- */
  const tabRefs = useRef<Record<BookingTab, HTMLButtonElement | null>>({ upcoming: null, past: null, cancelled: null });
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useIsoLayoutEffect(() => {
    const measure = () => {
      const el = tabRefs.current[tab];
      if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [tab, grouped.upcoming.length, grouped.past.length, grouped.cancelled.length]);

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length].id;
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  /* ---------- actions ---------- */
  const cancelBooking = async (b: Booking) => {
    setCancellingId(b.id);
    try {
      if (b.source === 'device') {
        const { removeQueuedBooking } = await import('@/lib/offline/db');
        const localId = b.id.replace(/^device-/, '');
        await removeQueuedBooking(localId);
        await loadDeviceQueue();
      } else {
        const token = getAccessToken();
        if (!token) throw new Error('Sign in to cancel this booking.');
        const updated = await bookingsApi.cancel(b.id, token);
        setBookings((list) => list.map((item) => item.id === b.id
          ? { ...item, status: updated.status, qrCodeToken: updated.qr_code_token }
          : item));
      }
      setCancellingId(null);
      setConfirmingId(null);
      setToast({
        id: Date.now(),
        text: b.source === 'device' ? `${b.title} removed from your offline queue.` : `${b.title} booking cancelled.`,
      });
    } catch (error) {
      setCancellingId(null);
      setToast({ id: Date.now(), text: getApiErrorMessage(error, 'Could not cancel this booking.') });
    }
  };

  const payBooking = async (booking: Booking) => {
    const token = getAccessToken();
    if (!token) {
      setToast({ id: Date.now(), text: 'Sign in before completing payment.' });
      return;
    }

    setPayingId(booking.id);
    try {
      const callbackUrl = new URL(href('/bookings'), window.location.origin);
      callbackUrl.searchParams.set('payment_return', '1');
      callbackUrl.searchParams.set('booking_id', booking.id);
      const payment = await paymentsApi.initiate(booking.id, callbackUrl.toString(), token);
      window.location.assign(payment.authorization_url);
    } catch (error) {
      setToast({ id: Date.now(), text: getApiErrorMessage(error, 'Could not start secure payment.') });
      setPayingId(null);
    }
  };

  const syncNow = async () => {
    if (!isOnline || syncing) return;
    const token = getAccessToken();
    if (!token) {
      setToast({ id: Date.now(), text: 'Sign in before syncing offline bookings.' });
      return;
    }
    setSyncing(true);
    try {
      const { syncPendingBookings } = await import('@/lib/offline/sync');
      const result = await syncPendingBookings(token);
      await Promise.all([loadDeviceQueue(), loadBookings()]);
      setToast({
        id: Date.now(),
        text: result.failed.length
          ? `${result.succeeded.length} booking(s) synced; ${result.failed.length} need attention.`
          : `${result.succeeded.length} offline booking(s) synced.`,
      });
    } catch (error) {
      setToast({ id: Date.now(), text: getApiErrorMessage(error, 'Offline bookings could not be synced.') });
    } finally {
      setSyncing(false);
    }
  };

  const list = grouped[tab];

  return (
    <>
      {/* Page heading */}
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-[#111811] text-white">
        <Image
          src="/images/Booking.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[58%_center]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(9,18,12,.94)_0%,rgba(9,18,12,.86)_36%,rgba(9,18,12,.60)_66%,rgba(9,18,12,.28)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(8,16,10,.55)_0%,transparent_48%)]"
        />
        <div className="relative z-10 mx-auto w-full max-w-6xl px-container-padding-mobile py-11 sm:py-14 md:px-10 md:py-16">
          <div className="max-w-[620px] animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#e7bd68]/35 bg-[#111811]/55 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[.2em] text-[#f0cd83] shadow-[0_8px_24px_-14px_rgba(0,0,0,.8)] backdrop-blur-md">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">confirmation_number</span>
              Your journeys, all in one place
            </p>
            <h1 className="mt-5 font-display text-[42px] font-medium leading-[1.02] tracking-tight text-white sm:text-[50px] md:text-[60px]">
              My <span className="italic text-[#e7bd68]">bookings</span>
            </h1>
            <p className="mt-4 max-w-[510px] text-[14px] leading-6 text-white/80 sm:text-[15px] sm:leading-7">
              Your reservations, payment status and booking tokens, all in one place.
            </p>
          </div>

          <dl
            className="mt-7 grid max-w-[560px] animate-fade-up grid-cols-3 divide-x divide-white/15 rounded-2xl border border-white/15 bg-[#101811]/75 py-4 shadow-[0_18px_48px_-28px_rgba(0,0,0,.9)] backdrop-blur-md sm:mt-8 sm:py-5"
            style={{ animationDelay: '120ms' }}
          >
            <div className="px-3 sm:px-5">
              <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/55 sm:text-[10px] sm:tracking-[0.14em]">Next trip</dt>
              <dd className="tabular mt-1.5 font-display text-[19px] font-medium tracking-tight text-[#f0cd83] sm:text-[22px]">
                {nextIn === null ? '—' : nextIn <= 0 ? 'Today' : nextIn === 1 ? 'Tomorrow' : `${nextIn} days`}
              </dd>
            </div>
            <div className="px-3 sm:px-5">
              <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/55 sm:text-[10px] sm:tracking-[0.14em]">Upcoming</dt>
              <dd className="tabular mt-1.5 font-display text-[19px] font-medium tracking-tight text-white sm:text-[22px]">{grouped.upcoming.length}</dd>
            </div>
            <div className="px-3 sm:px-5">
              <dt className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/55 sm:text-[10px] sm:tracking-[0.14em]">This year</dt>
              <dd className="tabular mt-1.5 font-display text-[19px] font-medium tracking-tight text-white sm:text-[22px]">{formatCedi(spentThisYear)}</dd>
            </div>
          </dl>

          {/* Offline / sync notice */}
          <div className="mt-6 max-w-[600px]" aria-live="polite">
            {!isOnline ? (
              <div key="offline" className="flex animate-slide-down items-start gap-3 rounded-2xl border border-ocean-sky/30 bg-ink px-5 py-4 text-white shadow-soft">
                <span className="material-symbols-outlined mt-0.5 text-[20px] text-ocean-sky" aria-hidden="true">
                  cloud_off
                </span>
                <div className="text-[14px] leading-relaxed">
                  <p className="font-medium">You’re offline — payment and booking updates need a connection.</p>
                  <p className="text-white/70">
                    Any saved offline bookings will sync automatically when you’re back on signal.
                    {queuedCount > 0 && ` ${queuedCount} booking${queuedCount === 1 ? '' : 's'} waiting.`}
                  </p>
                </div>
              </div>
            ) : queuedCount > 0 ? (
              <div
                key="queued"
                className="flex animate-slide-down flex-col gap-4 rounded-2xl border border-ocean/25 bg-ocean-tint/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined mt-0.5 text-[20px] text-ocean" aria-hidden="true">
                    {syncing ? 'sync' : 'cloud_upload'}
                  </span>
                  <div className="text-[14px] leading-relaxed">
                    <p className="font-medium text-ink">
                      {failedQueueCount > 0
                        ? `${failedQueueCount} offline booking${failedQueueCount === 1 ? '' : 's'} need attention`
                        : `${queuedCount} booking${queuedCount === 1 ? '' : 's'} made offline ${queuedCount === 1 ? 'is' : 'are'} waiting to sync`}
                    </p>
                    <p className="text-on-surface-variant">
                      {failedQueueCount > 0
                        ? 'See each booking for its sync error, then retry after resolving it.'
                        : 'They sync on their own when the connection is steady. Nothing is charged until the operator confirms.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={syncNow}
                  disabled={syncing}
                  className="press inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-ocean px-4 py-2 text-[13px] font-medium text-white shadow-soft transition-colors hover:bg-ocean-deep disabled:cursor-wait sm:self-auto"
                >
                  <span className={`material-symbols-outlined text-[18px] ${syncing ? 'animate-spin' : ''}`} aria-hidden="true">
                    sync
                  </span>
                  {syncing ? 'Syncing…' : 'Sync now'}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Tabs */}
      <section className="mx-auto w-full max-w-6xl px-container-padding-mobile pb-20 pt-8 md:px-10 md:pb-28">
        <div className="relative border-b border-outline-variant/70">
          <div role="tablist" aria-label="Booking status" className="hide-scrollbar flex gap-6 overflow-x-auto md:gap-8">
            {TABS.map((t, i) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`bookings-tab-${t.id}`}
                  aria-selected={active}
                  aria-controls={`bookings-panel-${t.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => {
                    setTab(t.id);
                    setConfirmingId(null);
                  }}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={`flex shrink-0 items-center gap-2 pb-3.5 pt-1 text-[15px] font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                    active ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {t.label}
                  <span
                    className={`tabular rounded-full px-2 py-0.5 text-[12px] transition-colors duration-300 ${
                      active ? 'bg-ink text-white' : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {grouped[t.id].length}
                  </span>
                </button>
              );
            })}
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-px left-0 h-[2px] rounded-full bg-primary transition-[transform,width] duration-500 ease-out-expo"
            style={{
              width: indicator?.width ?? 0,
              transform: `translateX(${indicator?.left ?? 0}px)`,
            }}
          />
        </div>

        <div
          key={tab}
          id={`bookings-panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`bookings-tab-${tab}`}
          className="mt-8"
        >
          {bookingsError && (
            <div role="alert" className="mb-5 flex flex-col gap-3 rounded-2xl border border-error/30 bg-error/[0.04] px-5 py-4 text-[14px] text-on-surface sm:flex-row sm:items-center sm:justify-between">
              <p>{bookingsError}</p>
              <button type="button" onClick={() => void loadBookings()} className="shrink-0 font-medium text-primary underline underline-offset-2">
                Try again
              </button>
            </div>
          )}
          {requiresLogin && list.length === 0 ? (
            <div className="animate-fade-up rounded-3xl border border-outline-variant/70 bg-surface-container-lowest px-6 py-12 text-center">
              <span className="material-symbols-outlined text-[36px] text-primary" aria-hidden="true">lock</span>
              <h2 className="mt-4 font-display text-[28px] font-medium tracking-tight text-on-surface">Sign in to see your bookings</h2>
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-on-surface-variant">
                Your reservations and payment-confirmed tickets are linked to your GhanaXplore account.
              </p>
              <Link href={href('/login')} className="mt-6 inline-flex rounded-full bg-ink px-5 py-3 text-[14px] font-medium text-white transition-colors hover:bg-primary">
                Sign in
              </Link>
            </div>
          ) : bookingsLoading && list.length === 0 ? (
            <div className="space-y-4" aria-label="Loading bookings" aria-busy="true">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex gap-4 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5">
                  <div className="skeleton h-20 w-20 rounded-2xl" />
                  <div className="flex-1 space-y-3">
                    <div className="skeleton h-4 w-2/3 rounded-full" />
                    <div className="skeleton h-3 w-1/3 rounded-full" />
                    <div className="skeleton h-3 w-1/2 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="animate-fade-up flex flex-col items-start gap-5 rounded-3xl border border-dashed border-outline-variant px-6 py-14 md:flex-row md:items-center md:justify-between md:px-12">
              <div className="max-w-md">
                <h2 className="font-display text-[28px] font-medium leading-tight tracking-tight text-on-surface">{EMPTY[tab].title}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-on-surface-variant">{EMPTY[tab].body}</p>
              </div>
              <Link
                href={href('/attractions')}
                className="press group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[14px] font-medium text-white transition-colors duration-300 hover:bg-primary"
              >
                Browse attractions
                <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          ) : (
            <ol className="stagger space-y-4">
              {list.map((b, i) => (
                <BookingCard
                  key={b.id}
                  booking={b}
                  index={i}
                  confirming={confirmingId === b.id}
                  cancelling={cancellingId === b.id}
                  paying={payingId === b.id}
                  now={now}
                  onTicket={() => setTicket(b)}
                  onAskCancel={() => setConfirmingId(b.id)}
                  onKeep={() => setConfirmingId(null)}
                  onCancel={() => cancelBooking(b)}
                  onPay={() => payBooking(b)}
                />
              ))}
            </ol>
          )}
        </div>

        {/* How offline booking works */}
        <Reveal as="aside" className="mt-16 grid gap-8 border-t border-outline-variant/70 pt-10 md:grid-cols-[1fr_2fr] md:gap-12">
          <div>
            <p className="eyebrow text-clay">Booking without signal</p>
            <h2 className="mt-4 font-display text-[26px] font-medium leading-tight tracking-tight text-on-surface">
              Patchy network on the road to Mole? Book anyway.
            </h2>
          </div>
          <ol className="grid gap-6 sm:grid-cols-3">
            {[
              ['Book offline', 'Choose your date and guests as normal. The booking is saved securely on this device.'],
              ['We hold it here', 'It shows above as “Waiting to sync”. Nothing is charged while it waits.'],
              ['Synced on signal', 'The moment you reconnect, it’s sent to the operator and your QR ticket is issued.'],
            ].map(([title, body], i) => (
              <li key={title} className="border-t border-outline-variant/70 pt-4 sm:border-t-0 sm:pt-0">
                <span className="tabular font-display text-[15px] text-clay">0{i + 1}</span>
                <p className="mt-2 text-[15px] font-medium text-on-surface">{title}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-on-surface-variant">{body}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {ticket && <TicketModal booking={ticket} onClose={() => setTicket(null)} />}

      {/* Toast */}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-8 md:justify-end md:px-8" aria-live="polite">
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto flex max-w-sm animate-fade-up items-start gap-3 rounded-2xl bg-ink px-4 py-3.5 text-[14px] text-white shadow-lift"
          >
            <span className="material-symbols-outlined mt-px text-[20px] text-secondary-fixed" aria-hidden="true">
              check_circle
            </span>
            <p className="leading-snug">{toast.text}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss"
              className="-mr-1 ml-1 text-white/60 transition-colors hover:text-white"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/* ---------- card ---------- */

function BookingCard({
  booking: b,
  index,
  confirming,
  cancelling,
  paying,
  now,
  onTicket,
  onAskCancel,
  onKeep,
  onCancel,
  onPay,
}: {
  booking: Booking;
  index: number;
  confirming: boolean;
  cancelling: boolean;
  paying: boolean;
  now: Date | null;
  onTicket: () => void;
  onAskCancel: () => void;
  onKeep: () => void;
  onCancel: () => void;
  onPay: () => void;
}) {
  const href = useLocaleHref();
  const t = tabFor(b.status);
  const muted = t !== 'upcoming';
  const days = now && t === 'upcoming' ? daysUntil(b.date, now) : null;
  const freeCancel = days === null || days > 2;

  return (
    <li
      style={{ ['--i' as string]: index } as CSSProperties}
      className={`group overflow-hidden rounded-2xl border bg-surface-container-lowest transition-[border-color,box-shadow] duration-500 ${
        confirming ? 'border-error/40 shadow-soft' : 'border-outline-variant/70 hover:border-outline-variant hover:shadow-soft'
      }`}
    >
      <div className="flex flex-col gap-5 p-4 sm:flex-row sm:p-5">
        <div className="flex gap-4 sm:contents">
          <DateBlock iso={b.date} time={b.time} muted={muted} />
          <div className="img-zoom relative h-[124px] flex-1 overflow-hidden rounded-xl bg-surface-container sm:h-auto sm:w-44 sm:flex-none">
            {b.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.image} alt={b.alt} loading={index > 1 ? 'lazy' : undefined} className={`h-full w-full object-cover ${muted ? 'grayscale-[35%]' : ''}`} />
            ) : (
              <div className="flex h-full items-center justify-center bg-surface-container text-on-surface-variant" aria-hidden="true">
                <span className="material-symbols-outlined text-[34px]">landscape</span>
              </div>
            )}
            {days !== null && days >= 0 && days <= 14 && b.status !== 'queued' && (
              <span className="absolute left-2 top-2 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                {days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}
              </span>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <p className="text-[12px] font-medium uppercase tracking-[0.14em] text-outline">
                {b.place ? `${b.place}, ` : ''}
                {b.region}
              </p>
              <h3 className="mt-1 font-display text-[22px] font-medium leading-tight tracking-tight text-on-surface">{b.title}</h3>
              <p className="mt-0.5 text-[14px] text-on-surface-variant">{b.experience}</p>
              {b.syncError && (
                <p className="mt-2 text-[13px] text-error">Sync needs attention: {b.syncError}</p>
              )}
            </div>
            <StatusPill status={b.status} syncError={b.syncError} />
          </div>

          <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-on-surface-variant">
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Guests</dt>
              <span className="material-symbols-outlined text-[17px] text-outline" aria-hidden="true">group</span>
              <dd>{guestsLabel(b)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Duration</dt>
              <span className="material-symbols-outlined text-[17px] text-outline" aria-hidden="true">schedule</span>
              <dd>{b.duration}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="sr-only">Booking code</dt>
              <span className="material-symbols-outlined text-[17px] text-outline" aria-hidden="true">confirmation_number</span>
              <dd className="tabular font-mono text-[12.5px]">{b.code}</dd>
            </div>
          </dl>

          {t === 'cancelled' && (
            <p className="mt-3 text-[13px] text-on-surface-variant">
              Cancelled {b.cancelledOn ? formatDate(b.cancelledOn) : ''}
              {b.refund ? ` · ${formatCedi(b.refund)} refunded to ${b.paidWith ?? 'your original payment method'}` : ''}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-outline">{t === 'cancelled' ? 'Was' : 'Total'}</p>
              <p className={`tabular font-display text-[22px] tracking-tight ${t === 'cancelled' ? 'text-on-surface-variant line-through decoration-1' : 'text-on-surface'}`}>
                {b.total === null ? 'On sync' : formatCedi(b.total)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {t !== 'cancelled' && (
                <button
                  type="button"
                  onClick={onTicket}
                  className="press inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] font-medium text-white transition-colors duration-300 hover:bg-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">qr_code_2</span>
                  View ticket
                </button>
              )}
              {t === 'upcoming' && (
                b.coords && (
                  <a
                    href={directionsUrl(b.coords)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="press inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[13px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">near_me</span>
                    Get directions
                  </a>
                )
              )}
              {b.source === 'server' && b.status === 'pending' && (b.total ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={onPay}
                  disabled={paying}
                  className="press inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-ink disabled:cursor-wait disabled:opacity-70"
                >
                  {paying && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />}
                  {paying ? 'Opening checkout…' : 'Complete payment'}
                </button>
              )}
              {t !== 'upcoming' && (
                <Link
                  href={href('/attractions')}
                  className="press inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[13px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">replay</span>
                  Book again
                </Link>
              )}
              {t === 'upcoming' && !confirming && (
                <button
                  type="button"
                  onClick={onAskCancel}
                  aria-label={`Cancel ${b.title} booking`}
                  className="rounded-full px-3 py-2 text-[13px] font-medium text-on-surface-variant transition-colors hover:bg-error/5 hover:text-error"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Inline cancel confirmation */}
      {confirming && (
        <div
          id={`cancel-${b.id}`}
          role="alertdialog"
          aria-labelledby={`cancel-title-${b.id}`}
          className="animate-slide-down border-t border-error/20 bg-error/[0.04] px-4 py-4 sm:px-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-[14px] leading-relaxed">
              <p id={`cancel-title-${b.id}`} className="font-medium text-on-surface">
                {b.status === 'queued' ? 'Remove this booking from your offline queue?' : `Cancel your ${b.title} booking?`}
              </p>
              <p className="text-on-surface-variant">
                {b.status === 'queued'
                  ? 'It hasn’t been sent yet, so nothing will be charged.'
                  : b.source === 'server'
                    ? 'Your cancellation will be processed by the backend. Any refund status is shown after the payment record updates.'
                  : freeCancel
                    ? `You’ll get the full ${b.total ? formatCedi(b.total) : 'amount'} back${b.paidWith ? ` to ${b.paidWith}` : ''} within 3 working days.`
                    : 'This is within 48 hours of the visit, so the operator may keep part of the fee.'}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={onKeep}
                autoFocus
                className="press rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[13px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
              >
                Keep booking
              </button>
              <button
                type="button"
                onClick={onCancel}
                disabled={cancelling}
                className="press inline-flex items-center gap-2 rounded-full bg-error px-4 py-2 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-wait"
              >
                {cancelling && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />}
                {cancelling ? 'Cancelling…' : 'Yes, cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
