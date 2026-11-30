'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageHeading, PortalShell } from '@/components/portal/PortalShell';
import { CountUp } from '@/components/ui/CountUp';
import {
  BOOKING_STATUSES,
  DEMO_TODAY,
  bookingStatusTone,
  operatorBookings,
  type Booking,
  type BookingStatus,
} from '@/components/operator/operatorBookingData';
import { getAccessToken } from '@/lib/auth/session';
import { getApiErrorMessage } from '@/lib/api/client';
import { operatorApi, type ManagedBooking } from '@/lib/api/operator';

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

type StatusFilter = 'All' | BookingStatus;
type DateFilter = 'any' | 'today' | 'yesterday' | 'week';

const PAGE_SIZE = 4;

const DATE_OPTIONS: { value: DateFilter; label: string }[] = [
  { value: 'any', label: 'Any date' },
  { value: 'today', label: 'Today · 24 Oct' },
  { value: 'yesterday', label: 'Yesterday · 23 Oct' },
  { value: 'week', label: 'Last 7 days' },
];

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
  return new Intl.DateTimeFormat('en-GB', options ?? { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(`${date}T12:00:00`),
  );
}

function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

function formatAmount(amount: number) {
  return `₵${amount.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function daysBefore(date: string, reference = DEMO_TODAY) {
  return Math.round((new Date(`${reference}T12:00:00`).getTime() - new Date(`${date}T12:00:00`).getTime()) / 86_400_000);
}

function matchesDate(booking: Booking, filter: DateFilter) {
  const diff = daysBefore(booking.date);
  if (filter === 'today') return diff === 0;
  if (filter === 'yesterday') return diff === 1;
  if (filter === 'week') return diff >= 0 && diff < 7;
  return true;
}

function StatusPill({ status }: { status: BookingStatus }) {
  const tone = bookingStatusTone[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium ${tone.pill}`}>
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
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex justify-center px-4 sm:bottom-6 sm:left-auto sm:right-6 sm:justify-end"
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
/*  Segmented filter with sliding indicator                            */
/* ------------------------------------------------------------------ */

function SegmentedFilter<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const active = Array.from(list.querySelectorAll<HTMLButtonElement>('button[data-value]')).find(
      (button) => button.dataset.value === value,
    );
    if (active) setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
  }, [value]);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => window.removeEventListener('resize', measure);
  }, [measure, options]);

  return (
    <div className="hide-scrollbar -mx-1 overflow-x-auto px-1">
      <div
        ref={listRef}
        role="group"
        aria-label={label}
        className="relative inline-flex min-w-max items-center gap-0.5 rounded-xl bg-surface-container p-1"
      >
        {indicator && (
          <span
            aria-hidden="true"
            className="absolute bottom-1 top-1 rounded-lg bg-surface-container-lowest shadow-soft transition-[left,width] duration-500 ease-out-expo"
            style={{ left: indicator.left, width: indicator.width }}
          />
        )}
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              data-value={option.value}
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={`relative z-10 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                active ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {option.label}
              {option.count !== undefined && (
                <span
                  className={`tabular rounded-md px-1.5 text-[11px] transition-colors ${
                    active ? 'bg-primary/10 text-primary' : 'bg-surface-container-high text-outline'
                  }`}
                >
                  {option.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function OperatorBookings() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [attractionFilter, setAttractionFilter] = useState('All attractions');
  const [dateFilter, setDateFilter] = useState<DateFilter>('any');
  const [page, setPage] = useState(0);
  const { toast, show, dismiss } = useToast();

  const attractions = useMemo(() => [...new Set(operatorBookings.map((booking) => booking.attraction))], []);

  /* Everything except the status filter — used for segment counts. */
  const baseFiltered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return operatorBookings.filter((booking) => {
      const matchesQuery =
        !normalizedQuery ||
        [booking.guest, booking.id, booking.email, booking.attraction, booking.experience]
          .join(' ')
          .toLowerCase()
          .includes(normalizedQuery);
      return (
        matchesQuery &&
        (attractionFilter === 'All attractions' || booking.attraction === attractionFilter) &&
        matchesDate(booking, dateFilter)
      );
    });
  }, [attractionFilter, dateFilter, query]);

  const filteredBookings = useMemo(
    () => baseFiltered.filter((booking) => statusFilter === 'All' || booking.status === statusFilter),
    [baseFiltered, statusFilter],
  );

  useEffect(() => setPage(0), [query, statusFilter, attractionFilter, dateFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredBookings.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageItems = filteredBookings.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);
  const rangeStart = filteredBookings.length ? currentPage * PAGE_SIZE + 1 : 0;
  const rangeEnd = currentPage * PAGE_SIZE + pageItems.length;

  const statusOptions = useMemo(
    () => [
      { value: 'All' as StatusFilter, label: 'All', count: baseFiltered.length },
      ...BOOKING_STATUSES.map((status) => ({
        value: status as StatusFilter,
        label: status,
        count: baseFiltered.filter((booking) => booking.status === status).length,
      })),
    ],
    [baseFiltered],
  );

  const pendingCount = operatorBookings.filter((booking) => booking.status === 'Pending').length;
  const todaysBookings = operatorBookings
    .filter((booking) => booking.date === DEMO_TODAY && booking.status !== 'Cancelled')
    .sort((a, b) => a.time.localeCompare(b.time));
  const arrivingToday = todaysBookings.length;
  const viewRevenue = filteredBookings
    .filter((booking) => booking.status !== 'Cancelled')
    .reduce((total, booking) => total + booking.amount, 0);
  const filtersActive =
    query.trim() !== '' || statusFilter !== 'All' || attractionFilter !== 'All attractions' || dateFilter !== 'any';

  function exportBookings() {
    const columns = ['Booking ID', 'Guest', 'Email', 'Attraction', 'Experience', 'Date', 'Time', 'Guests', 'Amount (GHS)', 'Status'];
    const rows = filteredBookings.map((booking) => [
      booking.id,
      booking.guest,
      booking.email,
      booking.attraction,
      booking.experience,
      booking.date,
      booking.time,
      String(booking.guests),
      booking.amount.toFixed(2),
      booking.status,
    ]);
    const csv = [columns, ...rows]
      .map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ghanaxplore-bookings.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    show(`Exported ${filteredBookings.length} booking${filteredBookings.length === 1 ? '' : 's'} to CSV.`);
  }

  function clearFilters() {
    setQuery('');
    setStatusFilter('All');
    setAttractionFilter('All attractions');
    setDateFilter('any');
  }

  const openBooking = (id: string) => router.push(`/operator/bookings/${id}`);

  const stats = [
    {
      label: 'Reservations',
      value: <CountUp value={1428} />,
      note: 'Season to date',
    },
    {
      label: 'Arriving today',
      value: <CountUp value={arrivingToday} />,
      note: todaysBookings[0] ? `First slot ${formatTime(todaysBookings[0].time)}` : 'No arrivals',
      live: true,
    },
    {
      label: 'Awaiting confirmation',
      value: <CountUp value={pendingCount} />,
      note: 'Reply within 24 hours',
      highlight: pendingCount > 0,
    },
    {
      label: filtersActive ? 'Revenue in view' : 'Revenue, all bookings',
      value: <span className="tabular">{formatAmount(viewRevenue).replace(/\.00$/, '')}</span>,
      note: 'Excludes cancellations',
    },
  ];

  return (
    <PortalShell portal="operator" breadcrumbs={[{ label: 'Bookings' }]}>
      <PageHeading
        eyebrow="Reservations"
        title="Bookings"
        description="Every guest heading to your sites this season — confirm pending requests, check people in, and keep an eye on today's arrivals."
        actions={
          <>
            <button
              type="button"
              onClick={exportBookings}
              className="press flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
            >
              <Icon name="download" className="text-[18px]" />
              Export
            </button>
            <button
              type="button"
              onClick={() => show('Manual booking creation is not connected in this demo.')}
              className="press group flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary"
            >
              <Icon name="add" className="text-[18px] transition-transform duration-300 group-hover:rotate-90" />
              New booking
            </button>
          </>
        }
      />

      {/* Stat strip */}
      <section
        aria-label="Booking summary"
        className="stagger mb-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-outline-variant/75 bg-surface-container-lowest shadow-soft lg:grid-cols-4"
      >
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            style={{ ['--i' as string]: index }}
            className={`relative p-4 sm:p-5 ${index % 2 === 1 ? 'border-l border-outline-variant/60' : ''} ${
              index >= 2 ? 'border-t border-outline-variant/60 lg:border-t-0' : ''
            } ${index === 2 ? 'lg:border-l' : ''}`}
          >
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-on-surface-variant sm:text-[13px]">
              {stat.live && (
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-ocean/60" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-ocean" />
                </span>
              )}
              {stat.highlight && <span className="h-1.5 w-1.5 rounded-full bg-sunset" />}
              {stat.label}
            </p>
            <p className="mt-2 font-display text-[26px] font-medium leading-none tracking-tight text-on-surface sm:text-[32px]">
              {stat.value}
            </p>
            <p className="mt-2 text-[12px] text-outline">{stat.note}</p>
          </div>
        ))}
      </section>

      {/* Toolbar */}
      <section aria-label="Search and filter bookings" className="mb-4 flex flex-col gap-3 animate-fade-up" style={{ animationDelay: '120ms' }}>
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
          <label className="group relative flex-1">
            <span className="sr-only">Search by guest, booking ID, email or attraction</span>
            <Icon
              name="search"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline transition-colors group-focus-within:text-primary"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search guest, booking ID or email"
              className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest py-2.5 pl-11 pr-4 text-[14px] transition placeholder:text-outline focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5 md:flex">
            <label className="relative">
              <span className="sr-only">Filter by attraction</span>
              <Icon name="landscape" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
              <select
                value={attractionFilter}
                onChange={(event) => setAttractionFilter(event.target.value)}
                className="w-full appearance-none truncate rounded-xl border border-outline-variant bg-surface-container-lowest py-2.5 pl-9 pr-8 text-[14px] transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 md:w-52"
              >
                <option>All attractions</option>
                {attractions.map((attraction) => (
                  <option key={attraction}>{attraction}</option>
                ))}
              </select>
              <Icon name="expand_more" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
            </label>
            <label className="relative">
              <span className="sr-only">Filter by visit date</span>
              <Icon name="calendar_today" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
              <select
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value as DateFilter)}
                className="w-full appearance-none rounded-xl border border-outline-variant bg-surface-container-lowest py-2.5 pl-9 pr-8 text-[14px] transition focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 md:w-48"
              >
                {DATE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Icon name="expand_more" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-outline" />
            </label>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <SegmentedFilter label="Filter by status" options={statusOptions} value={statusFilter} onChange={setStatusFilter} />
          {filtersActive && (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1 self-start text-[13px] font-medium text-primary animate-fade-in hover:text-primary-container sm:self-auto"
            >
              <Icon name="close" className="text-[16px]" />
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Results */}
      <section
        aria-label="Booking results"
        className="overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest animate-fade-up"
        style={{ animationDelay: '180ms' }}
      >
        {filteredBookings.length > 0 ? (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-outline-variant/60">
                    {['Guest', 'Experience', 'Visit', 'Party', 'Amount', 'Status'].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className={`px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-outline ${
                          heading === 'Amount' ? 'text-right' : ''
                        }`}
                      >
                        {heading}
                      </th>
                    ))}
                    <th scope="col" className="w-10 px-3">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody key={`${statusFilter}-${currentPage}-${dateFilter}-${attractionFilter}`} className="stagger">
                  {pageItems.map((booking, index) => (
                    <tr
                      key={booking.id}
                      onClick={() => openBooking(booking.id)}
                      style={{ ['--i' as string]: index }}
                      className="group cursor-pointer border-b border-outline-variant/40 transition-colors last:border-b-0 hover:bg-surface-container-low"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${booking.avatarClass}`}
                          >
                            {booking.initials}
                          </span>
                          <div className="min-w-0">
                            <Link
                              href={`/operator/bookings/${booking.id}`}
                              onClick={(event) => event.stopPropagation()}
                              className="block truncate text-[14px] font-medium text-on-surface focus-visible:underline focus-visible:outline-none"
                            >
                              {booking.guest}
                            </Link>
                            <p className="tabular text-[12px] text-outline">{booking.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-[14px] text-on-surface">{booking.experience}</p>
                        <p className="text-[12px] text-on-surface-variant">{booking.attraction}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <p className="text-[14px] text-on-surface">
                          {booking.date === DEMO_TODAY ? 'Today' : formatDate(booking.date)}
                        </p>
                        <p className="tabular text-[12px] text-on-surface-variant">{formatTime(booking.time)}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="tabular text-[14px] text-on-surface">{booking.guests}</p>
                        <p className="text-[12px] text-on-surface-variant">{booking.guestBreakdown}</p>
                      </td>
                      <td
                        className={`tabular whitespace-nowrap px-5 py-3.5 text-right text-[14px] font-medium ${
                          booking.status === 'Cancelled' ? 'text-outline line-through decoration-outline/50' : 'text-on-surface'
                        }`}
                      >
                        {formatAmount(booking.amount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusPill status={booking.status} />
                      </td>
                      <td className="px-3 py-3.5 text-right">
                        <Icon
                          name="chevron_right"
                          className="text-[20px] text-outline-variant transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-on-surface"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul key={`m-${statusFilter}-${currentPage}`} className="stagger divide-y divide-outline-variant/50 md:hidden">
              {pageItems.map((booking, index) => (
                <li key={booking.id} style={{ ['--i' as string]: index }}>
                  <Link
                    href={`/operator/bookings/${booking.id}`}
                    className="press flex flex-col gap-3 p-4 transition-colors active:bg-surface-container-low"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${booking.avatarClass}`}
                      >
                        {booking.initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-[15px] font-medium text-on-surface">{booking.guest}</p>
                          <StatusPill status={booking.status} />
                        </div>
                        <p className="truncate text-[13px] text-on-surface-variant">
                          {booking.experience} · {booking.attraction}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 pl-[52px] text-[13px]">
                      <span className="flex min-w-0 items-center gap-3 text-on-surface-variant">
                        <span className="tabular whitespace-nowrap">
                          {booking.date === DEMO_TODAY ? 'Today' : formatDate(booking.date, { day: 'numeric', month: 'short' })},{' '}
                          {formatTime(booking.time)}
                        </span>
                        <span className="flex items-center gap-1 whitespace-nowrap">
                          <Icon name="group" className="text-[16px] text-outline" />
                          <span className="tabular">{booking.guests}</span>
                        </span>
                      </span>
                      <span className="tabular whitespace-nowrap font-medium text-on-surface">{formatAmount(booking.amount)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>

            {/* Pagination */}
            <div className="flex items-center justify-between gap-3 border-t border-outline-variant/60 px-4 py-3 sm:px-5">
              <p className="tabular text-[13px] text-on-surface-variant">
                <span className="font-medium text-on-surface">
                  {rangeStart}–{rangeEnd}
                </span>{' '}
                of {filteredBookings.length}
              </p>
              <nav aria-label="Pagination" className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage(currentPage - 1)}
                  disabled={currentPage === 0}
                  aria-label="Previous page"
                  className="press flex h-9 w-9 items-center justify-center rounded-lg border border-outline-variant/70 text-on-surface transition-colors hover:bg-surface-container-low disabled:pointer-events-none disabled:opacity-40"
                >
                  <Icon name="chevron_left" className="text-[20px]" />
                </button>
                {Array.from({ length: pageCount }, (_, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setPage(index)}
                    aria-label={`Page ${index + 1}`}
                    aria-current={index === currentPage ? 'page' : undefined}
                    className={`tabular h-9 min-w-[2.25rem] rounded-lg px-3 text-[13px] font-medium transition-colors ${
                      index === currentPage ? 'bg-ink text-white' : 'text-on-surface-variant hover:bg-surface-container-low'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage(currentPage + 1)}
                  disabled={currentPage >= pageCount - 1}
                  aria-label="Next page"
                  className="press flex h-9 w-9 items-center justify-center rounded-lg border border-outline-variant/70 text-on-surface transition-colors hover:bg-surface-container-low disabled:pointer-events-none disabled:opacity-40"
                >
                  <Icon name="chevron_right" className="text-[20px]" />
                </button>
              </nav>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center px-6 py-16 text-center animate-fade-in sm:py-20">
            <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-outline-variant text-outline">
              <Icon name="event_busy" className="text-[28px]" />
            </span>
            <h2 className="font-display text-[22px] font-medium tracking-tight text-on-surface">Nothing matches those filters</h2>
            <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-on-surface-variant">
              {query.trim()
                ? `No bookings mention “${query.trim()}”. Check the spelling, or search by booking ID like GXP-88219.`
                : 'Try a wider date range or a different status — new requests usually arrive overnight.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="press mt-6 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium transition-colors hover:border-on-surface/30"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      <p className="mt-4 text-[12px] text-outline">Demo data · times shown in Accra (GMT)</p>

      <Toast toast={toast} onDismiss={dismiss} />
    </PortalShell>
  );
}
