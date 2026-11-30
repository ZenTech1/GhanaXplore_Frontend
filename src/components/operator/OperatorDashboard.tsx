'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { PortalShell, PageHeading } from '@/components/portal/PortalShell';
import { CountUp } from '@/components/ui/CountUp';
import { Reveal } from '@/components/ui/Reveal';
import { getApiErrorMessage } from '@/lib/api/client';
import { operatorApi } from '@/lib/api/operator';
import { getAccessToken } from '@/lib/auth/session';
import { initialAttractions } from './operatorAttractionData';
import {
  Icon,
  Pill,
  Progress,
  RevealSection,
  Sparkline,
  Toast,
  btnPrimary,
  btnSecondary,
  cardClass,
  useDismiss,
  useMounted,
  useToast,
  type PillTone,
} from './operatorAttractionsUi';

type BookingStatus = 'Confirmed' | 'Pending' | 'Cancelled';

interface Booking {
  id: string;
  visitor: string;
  initials: string;
  attraction: string;
  date: string;
  guests: number;
  amount: number;
  status: BookingStatus;
}

const initialBookings: Booking[] = [
  { id: 'BK-1248', visitor: 'Abena Mansa', initials: 'AM', attraction: 'Kakum Canopy Walk', date: 'Aug 14, 2024', guests: 2, amount: 150, status: 'Confirmed' },
  { id: 'BK-1247', visitor: 'John Doe', initials: 'JD', attraction: 'Elmina Castle Tour', date: 'Aug 15, 2024', guests: 4, amount: 200, status: 'Pending' },
  { id: 'BK-1246', visitor: 'Sarah Appiah', initials: 'SA', attraction: 'Mole Safari Park', date: 'Aug 12, 2024', guests: 3, amount: 320, status: 'Cancelled' },
  { id: 'BK-1245', visitor: 'Elena Grant', initials: 'EG', attraction: 'Kakum Canopy Walk', date: 'Aug 11, 2024', guests: 2, amount: 150, status: 'Confirmed' },
];

const bookingTone: Record<BookingStatus, PillTone> = {
  Confirmed: 'success',
  Pending: 'warning',
  Cancelled: 'danger',
};

const avatarTones = [
  'bg-gold-tint text-ink ring-1 ring-gold/30',
  'bg-primary/10 text-primary ring-1 ring-primary/20',
  'bg-ocean-tint text-ocean ring-1 ring-ocean/20',
  'bg-sunset-tint text-sunset ring-1 ring-sunset/20',
];

const kpis = [
  { label: 'Bookings', value: 1248, prefix: '', decimals: 0, delta: '+12%', up: true, note: 'vs. last 30 days', spark: [42, 48, 45, 52, 58, 55, 63, 61, 70, 74], dotCls: 'bg-primary' },
  { label: 'Revenue', value: 42900, prefix: '₵', decimals: 0, delta: '+8.4%', up: true, note: 'net of GTA levy', spark: [30, 34, 31, 38, 36, 41, 44, 43, 47, 50], dotCls: 'bg-gold' },
  { label: 'Visitors hosted', value: 3412, prefix: '', decimals: 0, delta: '+5.1%', up: true, note: 'checked in on site', spark: [60, 58, 62, 66, 64, 70, 69, 72, 71, 76], dotCls: 'bg-ocean' },
  { label: 'Cancellation rate', value: 3.2, prefix: '', decimals: 1, suffix: '%', delta: '−0.6 pt', up: true, note: 'lower is better', spark: [5.1, 4.8, 4.9, 4.4, 4.1, 4.3, 3.8, 3.6, 3.4, 3.2], dotCls: 'bg-sunset' },
] as const;

type Range = '7d' | '30d' | '12w';

const chartData: Record<Range, { labels: string[]; revenue: number[]; bookings: number[]; caption: string }> = {
  '7d': {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    revenue: [3100, 2850, 3400, 3900, 5200, 7650, 6400],
    bookings: [21, 19, 24, 27, 36, 52, 44],
    caption: 'Weekends carry the week — Saturday canopy walks sold out by 10:00.',
  },
  '30d': {
    labels: Array.from({ length: 30 }, (_, i) => (i % 5 === 0 ? `${i + 1}` : '')),
    revenue: [1200, 1350, 1100, 1500, 1800, 2400, 2100, 1300, 1250, 1400, 1650, 1900, 2600, 2300, 1350, 1500, 1450, 1700, 2000, 2850, 2500, 1500, 1600, 1550, 1800, 2200, 3050, 2700, 1650, 1750],
    bookings: [9, 10, 8, 11, 13, 17, 15, 9, 9, 10, 12, 14, 19, 16, 10, 11, 10, 12, 14, 20, 18, 11, 12, 11, 13, 16, 22, 19, 12, 13],
    caption: 'Each weekend beats the last — school-holiday traffic from Kumasi is building.',
  },
  '12w': {
    labels: ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12'],
    revenue: [7800, 8200, 7600, 9100, 9800, 9400, 10200, 11000, 10600, 11800, 12400, 13100],
    bookings: [58, 61, 55, 67, 72, 69, 75, 81, 78, 86, 91, 96],
    caption: 'Twelve-week revenue is up 68% since the Kakum listing went live with new photos.',
  },
};

const upcomingVisits = [
  { time: '08:30', day: 'Sat', title: 'Kakum canopy walk', meta: 'Group of 12 · Abena Mansa', tag: 'Guide: Yaw' },
  { time: '10:00', day: 'Sat', title: 'Elmina Castle heritage tour', meta: '4 guests · John Doe', tag: 'Awaiting confirmation' },
  { time: '06:15', day: 'Sun', title: 'Mole sunrise safari drive', meta: '6 guests · Okafor family', tag: 'Ranger: Issah' },
];

const initialTasks = [
  { id: 't1', label: 'Reply to 3 new reviews on Kakum National Park', done: false },
  { id: 't2', label: 'Upload fire-safety certificate for Elmina (GTA asks by 28 Nov)', done: false },
  { id: 't3', label: 'Confirm Saturday guide roster with Yaw and Efua', done: true },
  { id: 't4', label: 'Add rainy-season hours for Wli Waterfalls', done: false },
];

function formatCedi(value: number) {
  return `₵${value.toLocaleString('en-US')}`;
}

function compactCedi(value: number) {
  return value >= 1000 ? `₵${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : `₵${value}`;
}

/* ------------------------------------------------------------------ */
/*  Revenue chart                                                      */
/* ------------------------------------------------------------------ */

function RevenueChart({ range }: { range: Range }) {
  const data = chartData[range];
  const mounted = useMounted(60);
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.revenue);
  const ceiling = Math.ceil(max / 2000) * 2000;
  const ticks = [ceiling, ceiling / 2, 0];
  const dense = data.revenue.length > 12;
  const active = hover ?? data.revenue.length - 1;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div aria-live="polite">
          <p className="text-[13px] text-on-surface-variant">
            {data.labels[active] ? (range === '30d' ? `Day ${active + 1}` : data.labels[active]) : `Day ${active + 1}`}
          </p>
          <p className="tabular mt-0.5 font-display text-[28px] font-medium leading-none tracking-tight">
            {formatCedi(data.revenue[active])}
            <span className="ml-2 font-body text-[13px] font-normal tracking-normal text-on-surface-variant">
              · {data.bookings[active]} bookings
            </span>
          </p>
        </div>
        <div className="flex items-center gap-4 text-[12px] text-on-surface-variant">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-primary" />Revenue</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-secondary-container" />Peak day</span>
        </div>
      </div>

      <div className="relative flex h-56 gap-3 sm:h-64">
        {/* Y axis */}
        <div className="flex w-9 shrink-0 flex-col justify-between pb-6 text-right text-[11px] text-outline tabular">
          {ticks.map((t) => <span key={t}>{compactCedi(t)}</span>)}
        </div>
        <div className="relative min-w-0 flex-1">
          {/* gridlines */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-6 top-0 flex flex-col justify-between">
            {ticks.map((t) => <span key={t} className={`h-px w-full ${t === 0 ? 'bg-outline-variant' : 'border-t border-dashed border-outline-variant/60'}`} />)}
          </div>
          <div
            role="img"
            aria-label={`Revenue chart. Peak ${formatCedi(max)}.`}
            className={`absolute inset-x-0 bottom-6 top-0 flex items-end ${dense ? 'gap-[3px] sm:gap-1' : 'gap-2 sm:gap-4'}`}
            onMouseLeave={() => setHover(null)}
          >
            {data.revenue.map((value, i) => {
              const isPeak = value === max;
              const isActive = i === active;
              return (
                <button
                  key={i}
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => setHover(i)}
                  className="group relative flex h-full flex-1 items-end"
                >
                  <span
                    className={`w-full rounded-t-[4px] transition-[height,background-color,opacity] duration-[900ms] ease-out-expo ${
                      isPeak ? 'bg-secondary-container' : 'bg-primary'
                    } ${hover !== null && !isActive ? 'opacity-35' : 'opacity-100'}`}
                    style={{
                      height: mounted ? `${(value / ceiling) * 100}%` : '0%',
                      transitionDelay: mounted ? `${i * (dense ? 12 : 45)}ms, 0ms, 0ms` : '0ms',
                    }}
                  />
                </button>
              );
            })}
          </div>
          {/* x labels */}
          <div aria-hidden="true" className={`absolute inset-x-0 bottom-0 flex h-5 items-end ${dense ? 'gap-[3px] sm:gap-1' : 'gap-2 sm:gap-4'}`}>
            {data.labels.map((label, i) => (
              <span key={i} className={`flex-1 text-center text-[11px] ${i === active ? 'font-medium text-on-surface' : 'text-outline'}`}>
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 border-t border-outline-variant/60 pt-4 text-[13px] leading-relaxed text-on-surface-variant">
        <Icon name="insights" className="mr-1.5 align-[-4px] text-[18px] text-primary" />
        {data.caption}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Booking action menu                                                */
/* ------------------------------------------------------------------ */

function BookingMenu({
  booking,
  open,
  onToggle,
  onClose,
  onUpdate,
}: {
  booking: Booking;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onUpdate: (id: string, status: BookingStatus) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, onClose);
  const item = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14px] transition-colors';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Actions for booking ${booking.id}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onToggle}
        className={`flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface ${open ? 'bg-surface-container text-on-surface' : ''}`}
      >
        <Icon name="more_horiz" className="text-[20px]" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-1.5 w-52 origin-top-right rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-1.5 text-left shadow-lift animate-slide-down"
        >
          <p className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-outline">{booking.id}</p>
          {booking.status === 'Pending' && (
            <button type="button" role="menuitem" onClick={() => onUpdate(booking.id, 'Confirmed')} className={`${item} hover:bg-primary/5 hover:text-primary`}>
              <Icon name="check_circle" className="text-[18px]" />
              Confirm booking
            </button>
          )}
          <Link href="/operator/bookings" role="menuitem" className={`${item} hover:bg-surface-container-low`}>
            <Icon name="open_in_new" className="text-[18px]" />
            Open in bookings
          </Link>
          {booking.status !== 'Cancelled' ? (
            <button type="button" role="menuitem" onClick={() => onUpdate(booking.id, 'Cancelled')} className={`${item} text-error hover:bg-error/5`}>
              <Icon name="cancel" className="text-[18px]" />
              Cancel booking
            </button>
          ) : (
            <p className="px-3 py-2 text-[13px] text-on-surface-variant">Cancelled bookings can’t be changed.</p>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function OperatorDashboard() {
  const [bookings, setBookings] = useState(initialBookings);
  const [apiBookingIds, setApiBookingIds] = useState<Set<string>>(new Set());
  const [operatorFirstName, setOperatorFirstName] = useState('Kwame');
  const [actionMenuId, setActionMenuId] = useState<string | null>(null);
  const [showAllBookings, setShowAllBookings] = useState(false);
  const [range, setRange] = useState<Range>('7d');
  const [tasks, setTasks] = useState(initialTasks);
  const [greeting, setGreeting] = useState({ hello: 'Akwaaba', date: '' });
  const { toast, show, dismiss } = useToast();
  const visibleBookings = showAllBookings ? bookings : bookings.slice(0, 3);
  const closeMenu = useCallback(() => setActionMenuId(null), []);

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    setGreeting({
      hello: hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening',
      date: now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
    });
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    let cancelled = false;

    operatorApi
      .me(token)
      .then((user) => {
        if (!cancelled && user.first_name) setOperatorFirstName(user.first_name);
      })
      .catch(() => {});

    Promise.all([
      operatorApi.listManagedBookings(token, { per_page: 10 }),
      operatorApi.listMyAttractions(token, { per_page: 50 }).catch(() => null),
    ])
      .then(([bookingRes, attractionsRes]) => {
        if (cancelled || !bookingRes.items?.length) return;
        const attractionMap = new Map(
          (attractionsRes?.items ?? []).map((a) => [a.id, a.name]),
        );
        const mapped: Booking[] = bookingRes.items.map((item) => {
          const statusMap: Record<string, BookingStatus> = {
            confirmed: 'Confirmed',
            completed: 'Confirmed',
            pending: 'Pending',
            cancelled: 'Cancelled',
          };
          return {
            id: item.id,
            visitor: item.booking_reference,
            initials: item.booking_reference.slice(0, 2).toUpperCase(),
            attraction: (item.attraction_id && attractionMap.get(item.attraction_id)) || 'Attraction booking',
            date: new Date(item.visit_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            guests: item.party_size,
            amount: item.total_amount_ghs,
            status: statusMap[item.status] ?? 'Pending',
          };
        });
        setBookings(mapped);
        setApiBookingIds(new Set(mapped.map((b) => b.id)));
      })
      .catch(() => {
        // Keep demo bookings if unauthenticated or not an operator.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const topAttractions = useMemo(
    () =>
      initialAttractions
        .filter((a) => a.revenue != null)
        .sort((a, b) => (b.revenue ?? 0) - (a.revenue ?? 0)),
    [],
  );
  const topRevenue = topAttractions[0]?.revenue ?? 1;

  async function updateBookingStatus(id: string, status: BookingStatus) {
    setActionMenuId(null);
    const token = getAccessToken();
    if (token && apiBookingIds.has(id) && status === 'Confirmed') {
      try {
        await operatorApi.confirmBooking(token, id);
        setBookings((current) => current.map((booking) => (booking.id === id ? { ...booking, status } : booking)));
        show(`Booking ${id} confirmed.`, 'success');
        return;
      } catch (err) {
        show(getApiErrorMessage(err, 'Could not confirm booking.'), 'info');
        return;
      }
    }
    setBookings((current) => current.map((booking) => (booking.id === id ? { ...booking, status } : booking)));
    show(`Booking ${id} ${status === 'Confirmed' ? 'confirmed — the guest gets an SMS shortly' : 'cancelled'} (demo).`, status === 'Cancelled' ? 'info' : 'success');
  }

  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const openTasks = tasks.filter((t) => !t.done).length;

  return (
    <PortalShell portal="operator" breadcrumbs={[{ label: 'Overview' }]}>
      <PageHeading
        eyebrow={greeting.date || 'Operator portal'}
        title={`${greeting.hello}, ${operatorFirstName}`}
        description={
          <>
            Kakum’s canopy walk is carrying the week.{' '}
            {pendingCount > 0 ? (
              <span className="text-on-surface">{pendingCount} booking{pendingCount === 1 ? '' : 's'} still need{pendingCount === 1 ? 's' : ''} your confirmation.</span>
            ) : (
              'Every booking is confirmed.'
            )}
          </>
        }
        actions={
          <>
            <button type="button" onClick={() => show('Custom date ranges arrive with the analytics release.', 'info')} className={btnSecondary}>
              <Icon name="calendar_today" className="text-[18px]" />
              Aug 12 – Aug 19
            </button>
            <Link href="/operator/attractions#add-attraction" className={`${btnPrimary} group`}>
              <Icon name="add" className="text-[18px] transition-transform duration-300 group-hover:rotate-90" />
              New attraction
            </Link>
          </>
        }
      />

      {/* KPI row */}
      <section aria-label="Key metrics" className={`${cardClass} stagger grid grid-cols-1 overflow-hidden min-[420px]:grid-cols-2 xl:grid-cols-4`}>
        {kpis.map((kpi, i) => (
          <article
            key={kpi.label}
            style={{ ['--i' as string]: i }}
            className={`relative p-5 sm:p-6 ${i > 0 ? 'border-t border-outline-variant/60' : ''} ${
              i === 1 ? 'min-[420px]:border-l min-[420px]:border-t-0' : ''
            } ${i === 2 ? 'min-[420px]:border-l-0 xl:border-l xl:border-t-0' : ''} ${i === 3 ? 'min-[420px]:border-l xl:border-t-0' : ''}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[13px] font-medium text-on-surface-variant">
                <span className={`h-2 w-2 rounded-full ${kpi.dotCls}`} aria-hidden="true" />
                {kpi.label}
              </h2>
              <span className={`tabular inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${kpi.up ? 'bg-primary/10 text-primary' : 'bg-error/10 text-error'}`}>
                <Icon name={kpi.label === 'Cancellation rate' ? 'south_east' : 'north_east'} className="text-[13px]" />
                {kpi.delta}
              </span>
            </div>
            <p className="mt-3 font-display text-[30px] font-medium leading-none tracking-tight text-on-surface">
              <CountUp value={kpi.value} prefix={kpi.prefix} decimals={kpi.decimals} suffix={'suffix' in kpi ? kpi.suffix : ''} />
            </p>
            <div className="mt-4 flex items-end justify-between gap-3">
              <p className="text-[12px] text-outline">{kpi.note}</p>
              <Sparkline points={[...kpi.spark]} className="h-8 w-24 shrink-0" />
            </div>
          </article>
        ))}
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Revenue chart */}
        <RevealSection labelledBy="revenue-heading" className={`${cardClass} p-5 sm:p-6 xl:col-span-2`}>
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="revenue-heading" className="text-[15px] font-semibold">Revenue &amp; bookings</h2>
              <p className="mt-0.5 text-[13px] text-on-surface-variant">Hover a bar to inspect a day. Gold marks the best day in range.</p>
            </div>
            <div role="tablist" aria-label="Chart range" className="inline-flex rounded-xl bg-surface-container p-1">
              {(['7d', '30d', '12w'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={range === r}
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-300 ${
                    range === r ? 'bg-surface-container-lowest text-on-surface shadow-soft' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {r === '7d' ? '7 days' : r === '30d' ? '30 days' : '12 weeks'}
                </button>
              ))}
            </div>
          </div>
          <RevenueChart key={range} range={range} />
        </RevealSection>

        {/* Top attractions */}
        <RevealSection delay={80} labelledBy="top-heading" className={`${cardClass} flex flex-col p-5 sm:p-6`}>
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 id="top-heading" className="text-[15px] font-semibold">Top performers</h2>
              <p className="mt-0.5 text-[13px] text-on-surface-variant">Revenue this month</p>
            </div>
            <Link href="/operator/attractions" className="link-underline text-[13px] font-medium text-primary">All listings</Link>
          </div>
          <ol className="flex flex-1 flex-col divide-y divide-outline-variant/60">
            {topAttractions.map((attraction, i) => (
              <li key={attraction.id} className="py-4 first:pt-0 last:pb-0">
                <Link href={`/operator/attractions/${attraction.id}`} className="group flex items-center gap-3">
                  <span className="tabular w-5 shrink-0 font-display text-[18px] text-outline">{i + 1}</span>
                  <span className="img-zoom h-11 w-11 shrink-0 rounded-lg bg-sand">
                    {attraction.image ? (
                      <img src={attraction.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-primary/60"><Icon name="water" className="text-[20px]" /></span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[14px] font-medium transition-colors group-hover:text-primary">{attraction.name}</span>
                      <span className="tabular shrink-0 text-[13px] font-medium">{formatCedi(attraction.revenue ?? 0)}</span>
                    </span>
                    <Progress value={((attraction.revenue ?? 0) / topRevenue) * 100} delay={300 + i * 120} className="mt-2" barClassName={i === 0 ? 'bg-primary' : 'bg-primary/50'} />
                    <span className="mt-1.5 flex justify-between text-[12px] text-outline">
                      <span>{attraction.bookings?.toLocaleString('en-US')} bookings</span>
                      <span className={attraction.trend !== null && attraction.trend < 0 ? 'text-error' : 'text-primary'}>
                        {attraction.trend !== null && attraction.trend > 0 ? '+' : ''}{attraction.trend}%
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </RevealSection>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Recent bookings */}
        <RevealSection id="recent-bookings" labelledBy="bookings-heading" className={`${cardClass} relative z-10 min-w-0 xl:col-span-2`}>
          <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
            <div>
              <h2 id="bookings-heading" className="text-[15px] font-semibold">Recent bookings</h2>
              <p className="mt-0.5 text-[13px] text-on-surface-variant">Newest first · confirm pending requests within 24 hours</p>
            </div>
            <Link href="/operator/bookings" className="group inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary">
              View all
              <Icon name="arrow_forward" className="text-[16px] transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Desktop table */}
          <table className="hidden w-full text-left md:table">
            <thead>
              <tr className="border-y border-outline-variant/60 bg-surface-container-low/60 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface-variant">
                <th scope="col" className="py-2.5 pl-6 pr-3 font-medium">Guest</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Experience</th>
                <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">Visit date</th>
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Amount</th>
                <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                <th scope="col" className="py-2.5 pl-3 pr-4"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50 text-[14px]">
              {visibleBookings.map((booking, i) => (
                <tr key={booking.id} className="animate-fade-in transition-colors hover:bg-surface-container-low" style={{ animationDelay: `${i * 60}ms` }}>
                  <td className="py-3.5 pl-6 pr-3">
                    <div className="flex items-center gap-3">
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${avatarTones[i % avatarTones.length]}`}>
                        {booking.initials}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{booking.visitor}</span>
                        <span className="block text-[12px] text-outline">{booking.id} · {booking.guests} guests</span>
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-on-surface-variant">{booking.attraction}</td>
                  <td className="tabular hidden px-3 py-3.5 text-on-surface-variant lg:table-cell">{booking.date}</td>
                  <td className="tabular px-3 py-3.5 text-right font-medium">{formatCedi(booking.amount)}</td>
                  <td className="px-3 py-3.5"><Pill tone={bookingTone[booking.status]}>{booking.status}</Pill></td>
                  <td className="py-2 pl-3 pr-4 text-right">
                    <BookingMenu
                      booking={booking}
                      open={actionMenuId === booking.id}
                      onToggle={() => setActionMenuId((c) => (c === booking.id ? null : booking.id))}
                      onClose={closeMenu}
                      onUpdate={updateBookingStatus}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile cards */}
          <ul className="divide-y divide-outline-variant/60 border-t border-outline-variant/60 md:hidden">
            {visibleBookings.map((booking, i) => (
              <li key={booking.id} className="flex items-start gap-3 px-5 py-4">
                <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${avatarTones[i % avatarTones.length]}`}>
                  {booking.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-[14px] font-medium">{booking.visitor}</p>
                    <p className="tabular shrink-0 text-[14px] font-medium">{formatCedi(booking.amount)}</p>
                  </div>
                  <p className="truncate text-[13px] text-on-surface-variant">{booking.attraction}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <Pill tone={bookingTone[booking.status]}>{booking.status}</Pill>
                      <span className="tabular truncate text-[12px] text-outline">{booking.date}</span>
                    </span>
                    <BookingMenu
                      booking={booking}
                      open={actionMenuId === booking.id}
                      onToggle={() => setActionMenuId((c) => (c === booking.id ? null : booking.id))}
                      onClose={closeMenu}
                      onUpdate={updateBookingStatus}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {bookings.length > 3 && (
            <div className="border-t border-outline-variant/60 px-5 py-3 sm:px-6">
              <button
                type="button"
                onClick={() => setShowAllBookings((v) => !v)}
                aria-expanded={showAllBookings}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-on-surface-variant transition-colors hover:text-on-surface"
              >
                <Icon name={showAllBookings ? 'expand_less' : 'expand_more'} className="text-[18px]" />
                {showAllBookings ? 'Show less' : `Show ${bookings.length - 3} more`}
              </button>
            </div>
          )}
        </RevealSection>

        {/* Upcoming + tasks */}
        <div className="flex flex-col gap-6">
          <RevealSection delay={80} labelledBy="upcoming-heading" className={`${cardClass} p-5 sm:p-6`}>
            <div className="mb-4 flex items-center justify-between">
              <h2 id="upcoming-heading" className="text-[15px] font-semibold">This weekend</h2>
              <span className="flex items-center gap-1.5 text-[12px] text-on-surface-variant">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/50" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                22 guests expected
              </span>
            </div>
            <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[23px] before:top-2 before:w-px before:bg-outline-variant/70">
              {upcomingVisits.map((visit) => (
                <li key={visit.title} className="relative flex gap-3">
                  <span className="relative z-10 flex w-12 shrink-0 flex-col items-center rounded-lg border border-outline-variant/70 bg-surface-container-lowest py-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-outline">{visit.day}</span>
                    <span className="tabular text-[13px] font-semibold">{visit.time}</span>
                  </span>
                  <span className="min-w-0 pt-0.5">
                    <span className="block truncate text-[14px] font-medium">{visit.title}</span>
                    <span className="block text-[12px] text-on-surface-variant">{visit.meta}</span>
                    <span className={`mt-1 inline-block text-[12px] ${visit.tag.startsWith('Awaiting') ? 'font-medium text-sunset' : 'text-ocean'}`}>{visit.tag}</span>
                  </span>
                </li>
              ))}
            </ol>
          </RevealSection>

          <RevealSection delay={140} labelledBy="tasks-heading" className={`${cardClass} p-5 sm:p-6`}>
            <div className="mb-3 flex items-center justify-between">
              <h2 id="tasks-heading" className="text-[15px] font-semibold">To do</h2>
              <span className="tabular text-[12px] text-on-surface-variant">{openTasks} open</span>
            </div>
            <ul className="space-y-1">
              {tasks.map((task) => (
                <li key={task.id}>
                  <label className="group flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface-container-low">
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => setTasks((current) => current.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))}
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-all duration-300 peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20 ${
                        task.done ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant bg-surface-container-lowest group-hover:border-on-surface/40'
                      }`}
                    >
                      <Icon name="check" className={`text-[14px] transition-transform duration-300 ${task.done ? 'scale-100' : 'scale-0'}`} />
                    </span>
                    <span className={`text-[14px] leading-snug transition-colors ${task.done ? 'text-outline line-through' : 'text-on-surface'}`}>{task.label}</span>
                  </label>
                </li>
              ))}
            </ul>
          </RevealSection>
        </div>
      </div>

      {/* Feedback + quick links */}
      <Reveal id="feedback" className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <figure className={`${cardClass} relative overflow-hidden p-6 sm:p-8`}>
          <div className="kente-rule absolute inset-x-0 top-0" />
          <div className="flex items-center justify-between gap-3">
            <h2 id="feedback-heading" className="eyebrow text-primary">Latest review</h2>
            <span aria-label="5 out of 5 stars" className="flex text-secondary-container">
              {Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" filled className="text-[16px]" />)}
            </span>
          </div>
          <blockquote className="mt-4 font-display text-[21px] leading-snug tracking-tight text-on-surface sm:text-[24px]">
            “The canopy walk was breathtaking. Our guide Yaw knew every hornbill call — we stayed an extra hour.”
          </blockquote>
          <figcaption className="mt-5 text-[13px] text-on-surface-variant">
            Elena G. · Kakum National Park · 2 days ago
          </figcaption>
        </figure>
        <div className={`${cardClass} divide-y divide-outline-variant/60`}>
          {[
            { icon: 'reviews', label: 'Reply to reviews', meta: '24 new this month', onClick: () => show('Opening reviews is part of the next release — 24 are waiting.', 'info') },
            { icon: 'campaign', label: 'Run a Harmattan promotion', meta: 'Boost visibility Dec – Feb', onClick: () => show('Promotions aren’t connected in this demo yet.', 'info') },
            { icon: 'support_agent', label: 'Talk to GTA support', meta: 'Mon–Fri, 08:00 – 17:00', onClick: () => show('GTA support line: +233 30 222 2153 (demo).', 'info') },
          ].map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-surface-container-low"
            >
              <Icon name={action.icon} className="text-[22px] text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium">{action.label}</span>
                <span className="block text-[12px] text-on-surface-variant">{action.meta}</span>
              </span>
              <Icon name="chevron_right" className="text-[20px] text-outline transition-transform group-hover:translate-x-0.5" />
            </button>
          ))}
        </div>
      </Reveal>

      <Toast toast={toast} onDismiss={dismiss} />
    </PortalShell>
  );
}
