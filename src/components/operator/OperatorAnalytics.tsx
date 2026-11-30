'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { PageHeading, PortalShell } from '@/components/portal/PortalShell';
import { CountUp } from '@/components/ui/CountUp';

/* ------------------------------------------------------------------ */
/*  Demo data (deterministic — anchored to Thu 24 Oct 2024)            */
/* ------------------------------------------------------------------ */

type Period = '7D' | '30D' | '90D' | '1Y';
type Origin = 'Domestic' | 'International';

const ANCHOR = new Date('2024-10-24T12:00:00');

const PERIODS: { value: Period; label: string; long: string; compare: string }[] = [
  { value: '7D', label: '7D', long: 'Last 7 days', compare: 'vs previous 7 days' },
  { value: '30D', label: '30D', long: 'Last 30 days', compare: 'vs previous 30 days' },
  { value: '90D', label: '90D', long: 'Last 90 days', compare: 'vs previous quarter' },
  { value: '1Y', label: '12M', long: 'Last 12 months', compare: 'vs previous year' },
];

interface Kpis {
  revenue: number;
  bookings: number;
  visitors: number;
  conversion: number;
  deltas: { revenue: number; bookings: number; visitors: number; conversion: number };
}

const KPIS: Record<Period, Kpis> = {
  '7D': { revenue: 42_800, bookings: 248, visitors: 842, conversion: 18.2, deltas: { revenue: 12.4, bookings: 8.1, visitors: 9.6, conversion: -0.4 } },
  '30D': { revenue: 182_400, bookings: 1_046, visitors: 3_428, conversion: 18.6, deltas: { revenue: 9.8, bookings: 6.3, visitors: 7.2, conversion: 0.6 } },
  '90D': { revenue: 523_000, bookings: 3_010, visitors: 9_650, conversion: 19.1, deltas: { revenue: 14.2, bookings: 11.0, visitors: 12.5, conversion: 1.1 } },
  '1Y': { revenue: 1_280_000, bookings: 7_120, visitors: 23_804, conversion: 18.2, deltas: { revenue: 22.1, bookings: 18.4, visitors: 21.0, conversion: -0.3 } },
};

/** Day-of-week demand (Sun → Sat). Weekends carry the canopy walk. */
const WEEKDAY_WEIGHT = [1.35, 0.8, 0.78, 0.85, 0.9, 1.1, 1.45];
const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Seasonality Nov → Oct: December homecoming and the July/August diaspora summer. */
const MONTH_WEIGHT = [0.9, 1.5, 1.0, 0.75, 0.85, 1.0, 0.8, 0.85, 1.2, 1.3, 0.9, 0.95];

interface SeriesPoint {
  label: string;
  long: string;
  value: number;
  prev: number;
}

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

const fmt = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', options).format(date);

function buildSeries(period: Period): SeriesPoint[] {
  const { revenue, deltas } = KPIS[period];
  const previousTotal = revenue / (1 + deltas.revenue / 100);
  let raw: { label: string; long: string; w: number; pw: number }[] = [];

  const wave = (i: number, phase: number) => 1 + 0.12 * Math.sin(i * 0.9 + phase) + 0.06 * Math.cos(i * 2.1 + phase);

  if (period === '7D' || period === '30D') {
    const days = period === '7D' ? 7 : 30;
    raw = Array.from({ length: days }, (_, index) => {
      const date = addDays(ANCHOR, index - days + 1);
      const weight = WEEKDAY_WEIGHT[date.getDay()];
      return {
        label: period === '7D' ? fmt(date, { weekday: 'short' }) : fmt(date, { day: 'numeric', month: 'short' }),
        long: fmt(date, { weekday: 'long', day: 'numeric', month: 'short' }),
        w: weight * wave(index, 0.3) * (1 + index / days / 6),
        pw: weight * wave(index, 1.7),
      };
    });
  } else if (period === '90D') {
    raw = Array.from({ length: 13 }, (_, index) => {
      const start = addDays(ANCHOR, (index - 12) * 7 - 6);
      return {
        label: fmt(start, { day: 'numeric', month: 'short' }),
        long: `Week of ${fmt(start, { day: 'numeric', month: 'long' })}`,
        w: wave(index, 0.5) * (index > 2 && index < 6 ? 1.25 : 1) * (1 + index / 40),
        pw: wave(index, 2.2),
      };
    });
  } else {
    raw = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(2023, 10 + index, 1);
      return {
        label: fmt(date, { month: 'short' }),
        long: fmt(date, { month: 'long', year: 'numeric' }),
        w: MONTH_WEIGHT[index] * wave(index, 0.2) * (1 + index / 50),
        pw: MONTH_WEIGHT[index] * wave(index, 1.4) * 0.97,
      };
    });
  }

  const sum = raw.reduce((t, r) => t + r.w, 0);
  const prevSum = raw.reduce((t, r) => t + r.pw, 0);
  return raw.map((r) => ({
    label: r.label,
    long: r.long,
    value: Math.round((r.w / sum) * revenue),
    prev: Math.round((r.pw / prevSum) * previousTotal),
  }));
}

const SERIES: Record<Period, SeriesPoint[]> = {
  '7D': buildSeries('7D'),
  '30D': buildSeries('30D'),
  '90D': buildSeries('90D'),
  '1Y': buildSeries('1Y'),
};

const ATTRACTIONS = [
  { name: 'Kakum National Park', region: 'Central', bookings: 2_640, revenue: 486_000, rating: 4.9, delta: 4.2 },
  { name: 'Cape Coast Castle', region: 'Central', bookings: 2_105, revenue: 389_400, rating: 4.8, delta: 11.6 },
  { name: 'Elmina Castle', region: 'Central', bookings: 1_210, revenue: 198_200, rating: 4.5, delta: 7.9 },
  { name: 'Wli Falls', region: 'Volta', bookings: 698, revenue: 121_600, rating: 4.7, delta: -2.1 },
  { name: 'Mole National Park', region: 'Savannah', bookings: 467, revenue: 84_800, rating: 4.6, delta: 18.3 },
];

const ORIGINS: Record<Origin, { label: string; share: number }[]> = {
  Domestic: [
    { label: 'Greater Accra', share: 41 },
    { label: 'Ashanti', share: 22 },
    { label: 'Central', share: 14 },
    { label: 'Volta', share: 8 },
    { label: 'Western', share: 7 },
    { label: 'Other regions', share: 8 },
  ],
  International: [
    { label: 'United States', share: 32 },
    { label: 'United Kingdom', share: 24 },
    { label: 'Nigeria', share: 18 },
    { label: 'Germany', share: 12 },
    { label: 'Netherlands', share: 6 },
    { label: 'Elsewhere', share: 8 },
  ],
};
const DOMESTIC_SHARE = 62;

const TRAFFIC = [
  { label: 'Google search', share: 38 },
  { label: 'Instagram', share: 22 },
  { label: 'Direct & app', share: 17 },
  { label: 'TripAdvisor', share: 12 },
  { label: 'Partner hotels', share: 7 },
  { label: 'Other', share: 4 },
];

const PAYMENTS = [
  { label: 'Mobile Money', share: 65, meta: 'MTN, Telecel, AT' },
  { label: 'Card & online', share: 25, meta: 'Visa, Mastercard, GhanaPay' },
  { label: 'Cash at the gate', share: 10, meta: 'Walk-ins' },
];

/* ------------------------------------------------------------------ */
/*  Formatting helpers                                                 */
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

function compactCedi(value: number) {
  if (value >= 1_000_000) return `₵${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 10_000) return `₵${Math.round(value / 1000)}k`;
  if (value >= 1_000) return `₵${(value / 1000).toFixed(1)}k`;
  return `₵${Math.round(value)}`;
}

function fullCedi(value: number) {
  return `₵${Math.round(value).toLocaleString('en-GH')}`;
}

function niceStep(raw: number) {
  const pow = 10 ** Math.floor(Math.log10(raw));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pow;
}

function smoothPath(points: [number, number][]) {
  if (points.length < 2) return '';
  const r = (n: number) => Math.round(n * 10) / 10;
  let d = `M${r(points[0][0])},${r(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${r(c1x)},${r(c1y)} ${r(c2x)},${r(c2y)} ${r(p2[0])},${r(p2[1])}`;
  }
  return d;
}

function downloadCsv(period: Period) {
  const stats = KPIS[period];
  const label = PERIODS.find((p) => p.value === period)?.long ?? period;
  const rows: string[][] = [
    ['Metric', 'Value', 'Period'],
    ['Revenue (GHS)', String(stats.revenue), label],
    ['Bookings', String(stats.bookings), label],
    ['Visitors', String(stats.visitors), label],
    ['Conversion rate (%)', stats.conversion.toFixed(1), label],
    ...SERIES[period].map((point) => [`Revenue: ${point.long}`, String(point.value), label]),
  ];
  const csv = rows.map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `ghanaxplore-analytics-${period.toLowerCase()}.csv`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* ------------------------------------------------------------------ */
/*  Small hooks & primitives                                           */
/* ------------------------------------------------------------------ */

/** Flips to true two frames after mount so CSS transitions can run from their initial state. */
function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setMounted(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, []);
  return mounted;
}

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    setWidth(node.getBoundingClientRect().width);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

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
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex justify-center px-4 print:hidden sm:bottom-6 sm:left-auto sm:right-6 sm:justify-end"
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

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'md',
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  const measure = useCallback(() => {
    const active = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-value]') ?? []).find(
      (button) => button.dataset.value === value,
    );
    if (active) setIndicator({ left: active.offsetLeft, width: active.offsetWidth });
  }, [value]);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  return (
    <div ref={listRef} role="group" aria-label={label} className="relative inline-flex items-center rounded-xl bg-surface-container p-1">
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
            className={`tabular relative z-10 flex-1 rounded-lg font-medium transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              size === 'sm' ? 'px-3 py-1 text-[12px]' : 'px-3.5 py-1.5 text-[13px]'
            } ${active ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Delta({ value, unit = '%' }: { value: number; unit?: string }) {
  const up = value >= 0;
  return (
    <span
      className={`tabular inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[12px] font-medium ${
        up ? 'bg-primary/10 text-primary' : 'bg-error/10 text-error'
      }`}
    >
      <Icon name={up ? 'arrow_upward' : 'arrow_downward'} className="text-[13px]" />
      <span className="sr-only">{up ? 'Up' : 'Down'}</span>
      {Math.abs(value).toFixed(1)}
      {unit}
    </span>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const mounted = useMounted();
  const w = 96;
  const h = 28;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const points = values.map((v, i) => [(i / (values.length - 1)) * w, h - 2 - ((v - min) / (max - min || 1)) * (h - 4)] as [number, number]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-24 overflow-visible" aria-hidden="true">
      <path
        d={smoothPath(points)}
        fill="none"
        stroke="#0b6623"
        strokeWidth="1.75"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={mounted ? 0 : 1}
        style={{ transition: 'stroke-dashoffset 1.4s cubic-bezier(0.16, 1, 0.3, 1) 300ms' }}
      />
      <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="2.5" fill="#0b6623" className={`transition-opacity delay-1000 duration-500 ${mounted ? 'opacity-100' : 'opacity-0'}`} />
    </svg>
  );
}

function ShareBars({ items, accentFirst = false }: { items: { label: string; share: number; meta?: string }[]; accentFirst?: boolean }) {
  const mounted = useMounted();
  const max = Math.max(...items.map((item) => item.share));
  return (
    <ul className="space-y-3.5">
      {items.map((item, index) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
            <span className="min-w-0 truncate text-on-surface">
              {item.label}
              {item.meta && <span className="ml-2 text-[12px] text-outline">{item.meta}</span>}
            </span>
            <span className="tabular shrink-0 font-medium text-on-surface">{item.share}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-container">
            <div
              className={`h-full rounded-full transition-[width] duration-1000 ease-out-expo ${
                accentFirst && index === 0 ? 'bg-primary' : 'bg-primary/55'
              }`}
              style={{ width: mounted ? `${(item.share / max) * 100}%` : '0%', transitionDelay: `${index * 70}ms` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/*  Revenue area chart (pure SVG)                                      */
/* ------------------------------------------------------------------ */

function RevenueChart({ data, compareLabel }: { data: SeriesPoint[]; compareLabel: string }) {
  const [wrapRef, width] = useElementWidth<HTMLDivElement>();
  const [drawn, setDrawn] = useState(false);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (width === 0 || drawn) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setDrawn(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [width, drawn]);

  const height = width < 520 ? 220 : 280;
  const pad = { top: 28, right: 12, bottom: 30, left: 44 };
  const innerW = Math.max(0, width - pad.left - pad.right);
  const innerH = height - pad.top - pad.bottom;

  const geometry = useMemo(() => {
    const maxValue = Math.max(...data.map((d) => Math.max(d.value, d.prev)));
    const step = niceStep(maxValue / 4);
    const yMax = step * Math.ceil((maxValue * 1.08) / step);
    const ticks = Array.from({ length: Math.round(yMax / step) + 1 }, (_, i) => i * step);
    const x = (i: number) => pad.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v: number) => pad.top + innerH - (v / yMax) * innerH;
    const line = data.map((d, i) => [x(i), y(d.value)] as [number, number]);
    const prevLine = data.map((d, i) => [x(i), y(d.prev)] as [number, number]);
    const linePath = smoothPath(line);
    const areaPath = `${linePath} L${x(data.length - 1)},${pad.top + innerH} L${x(0)},${pad.top + innerH} Z`;
    const peakIndex = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
    const labelCount = width < 520 ? 4 : 7;
    const every = Math.max(1, Math.ceil(data.length / labelCount));
    const xLabels = data.map((_, i) => i).filter((i) => i % every === 0 || i === data.length - 1).filter((i, idx, arr) => {
      // Drop a label that would collide with the final one.
      const next = arr[idx + 1];
      return next === undefined || next - i >= every * 0.6;
    });
    return { ticks, x, y, line, linePath, areaPath, prevPath: smoothPath(prevLine), peakIndex, xLabels };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, innerW, innerH, width]);

  const indexFromX = (clientX: number, rect: DOMRect) => {
    const rel = clientX - rect.left - pad.left;
    const i = Math.round((rel / Math.max(innerW, 1)) * (data.length - 1));
    return Math.min(data.length - 1, Math.max(0, i));
  };

  const onKeyDown = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setHover((current) => {
        const base = current ?? (event.key === 'ArrowRight' ? -1 : data.length);
        return Math.min(data.length - 1, Math.max(0, base + (event.key === 'ArrowRight' ? 1 : -1)));
      });
    }
    if (event.key === 'Escape') setHover(null);
  };

  const peak = data[geometry.peakIndex];
  const hovered = hover !== null ? data[hover] : null;
  const tipX = hover !== null ? geometry.x(hover) : 0;
  const tipY = hovered ? geometry.y(hovered.value) : 0;
  const tipLeft = Math.min(Math.max(tipX, 84), Math.max(width - 84, 84));
  const tipBelow = tipY < 96;

  return (
    <div ref={wrapRef} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          className="block touch-pan-y overflow-visible rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          role="img"
          aria-label={`Revenue area chart. Peak ${fullCedi(peak.value)} on ${peak.long}. Use left and right arrow keys to inspect points.`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setHover(null)}
          onPointerMove={(event) => setHover(indexFromX(event.clientX, event.currentTarget.getBoundingClientRect()))}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="ghx-revenue-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#0b6623" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Gridlines + y labels */}
          {geometry.ticks.map((tick) => (
            <g key={tick} className="text-outline-variant">
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={geometry.y(tick)}
                y2={geometry.y(tick)}
                stroke="currentColor"
                strokeOpacity={tick === 0 ? 1 : 0.55}
                strokeDasharray={tick === 0 ? undefined : '2 4'}
              />
              <text x={pad.left - 10} y={geometry.y(tick)} dy="0.32em" textAnchor="end" className="fill-outline text-[11px] tabular">
                {tick === 0 ? '0' : compactCedi(tick)}
              </text>
            </g>
          ))}

          {/* x labels */}
          {geometry.xLabels.map((i) => (
            <text
              key={i}
              x={geometry.x(i)}
              y={height - 8}
              textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'}
              className={`text-[11px] transition-colors ${hover === i ? 'fill-on-surface' : 'fill-outline'}`}
            >
              {data[i].label}
            </text>
          ))}

          {/* Previous period */}
          <path
            d={geometry.prevPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            className={`text-outline transition-opacity delay-500 duration-700 ${drawn ? 'opacity-60' : 'opacity-0'}`}
          />

          {/* Area + line */}
          <path
            d={geometry.areaPath}
            fill="url(#ghx-revenue-fill)"
            className={`transition-opacity delay-300 duration-1000 ${drawn ? 'opacity-100' : 'opacity-0'}`}
          />
          <path
            d={geometry.linePath}
            fill="none"
            stroke="#0b6623"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={drawn ? 0 : 1}
            style={{ transition: 'stroke-dashoffset 1.6s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />

          {/* Peak highlight with direct label */}
          <g className={`transition-opacity delay-700 duration-500 ${drawn && hover === null ? 'opacity-100' : 'opacity-0'}`}>
            <circle cx={geometry.x(geometry.peakIndex)} cy={geometry.y(peak.value)} r="5" fill="#f5b700" stroke="#ffffff" strokeWidth="2" />
            <text
              x={geometry.x(geometry.peakIndex)}
              y={geometry.y(peak.value) - 12}
              textAnchor={geometry.peakIndex < 2 ? 'start' : geometry.peakIndex > data.length - 3 ? 'end' : 'middle'}
              className="fill-on-surface text-[12px] font-medium tabular"
            >
              Peak {compactCedi(peak.value)}
            </text>
          </g>

          {/* Hover crosshair */}
          {hovered && hover !== null && (
            <g pointerEvents="none">
              <line x1={tipX} x2={tipX} y1={pad.top - 8} y2={pad.top + innerH} stroke="#0d120e" strokeOpacity="0.18" />
              <circle cx={tipX} cy={geometry.y(hovered.prev)} r="3.5" fill="#ffffff" stroke="currentColor" strokeWidth="1.5" className="text-outline" />
              <circle cx={tipX} cy={tipY} r="5" fill="#0b6623" stroke="#ffffff" strokeWidth="2" />
            </g>
          )}

          {/* Hit area */}
          <rect x={pad.left} y={0} width={innerW} height={height} fill="transparent" />
        </svg>
      )}

      {hovered && (
        <div
          className="pointer-events-none absolute z-10 w-[168px] rounded-xl border border-outline-variant/70 bg-surface-container-lowest px-3 py-2.5 shadow-lift transition-[left,top] duration-150 ease-out"
          style={{
            left: tipLeft,
            top: tipBelow ? tipY + 14 : tipY - 14,
            transform: `translate(-50%, ${tipBelow ? '0' : '-100%'})`,
          }}
        >
          <p className="text-[12px] text-on-surface-variant">{hovered.long}</p>
          <p className="tabular mt-0.5 text-[16px] font-semibold text-on-surface">{fullCedi(hovered.value)}</p>
          <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-outline-variant/60 pt-1.5 text-[12px]">
            <span className="tabular text-outline">
              {compareLabel} {compactCedi(hovered.prev)}
            </span>
            <span className={`tabular font-medium ${hovered.value >= hovered.prev ? 'text-primary' : 'text-error'}`}>
              {hovered.value >= hovered.prev ? '+' : '−'}
              {Math.abs(((hovered.value - hovered.prev) / hovered.prev) * 100).toFixed(0)}%
            </span>
          </div>
        </div>
      )}

      {/* Accessible data table */}
      <table className="sr-only">
        <caption>Revenue by interval</caption>
        <thead>
          <tr>
            <th scope="col">Interval</th>
            <th scope="col">Revenue</th>
            <th scope="col">Previous period</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.long}>
              <th scope="row">{d.long}</th>
              <td>{fullCedi(d.value)}</td>
              <td>{fullCedi(d.prev)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Weekday bar chart                                                  */
/* ------------------------------------------------------------------ */

function WeekdayBars({ bookings }: { bookings: number }) {
  const mounted = useMounted();
  // Monday-first order reads more naturally for operators.
  const order = [1, 2, 3, 4, 5, 6, 0];
  const total = WEEKDAY_WEIGHT.reduce((t, w) => t + w, 0);
  const values = order.map((d) => ({ label: WEEKDAY_LABELS[d], value: Math.round((WEEKDAY_WEIGHT[d] / total) * bookings) }));
  const max = Math.max(...values.map((v) => v.value));
  const peak = values.find((v) => v.value === max)!;
  const peakShare = Math.round((peak.value / bookings) * 100);

  return (
    <div>
      <div className="relative flex h-[188px] items-end gap-2 border-b border-outline-variant sm:gap-3" role="img" aria-label={`Bookings by weekday. Busiest day ${peak.label} with ${peak.value} bookings.`}>
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-outline-variant/55" />
        {values.map((item, index) => {
          const isPeak = item.value === max;
          const pct = (item.value / (max * 1.12)) * 100;
          return (
            <div key={item.label} className="group relative flex h-full flex-1 flex-col items-center justify-end">
              <span
                className={`tabular mb-1.5 text-[11px] font-medium transition-opacity duration-300 ${
                  isPeak ? 'text-on-surface' : 'text-on-surface-variant opacity-0 group-hover:opacity-100'
                } ${mounted ? '' : 'opacity-0'}`}
                style={{ transitionDelay: mounted && isPeak ? '700ms' : '0ms' }}
              >
                {item.value.toLocaleString('en-GH')}
              </span>
              <div
                className={`w-full max-w-[40px] rounded-t-[4px] transition-[height,background-color] duration-700 ease-out-expo ${
                  isPeak ? 'bg-secondary-container' : 'bg-primary/25 group-hover:bg-primary/50'
                }`}
                style={{ height: mounted ? `${pct}%` : '0%', transitionDelay: mounted ? `${index * 60}ms, 0ms` : '0ms' }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3" aria-hidden="true">
        {values.map((item) => (
          <span key={item.label} className={`flex-1 text-center text-[11px] ${item.value === max ? 'font-semibold text-on-surface' : 'text-outline'}`}>
            {item.label}
          </span>
        ))}
      </div>
      <p className="mt-4 text-[13px] leading-relaxed text-on-surface-variant">
        <span className="font-medium text-on-surface">{peak.label === 'Sat' ? 'Saturdays' : peak.label}</span> carry {peakShare}% of bookings.
        An extra 7:00 AM canopy slot would absorb the overflow.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function OperatorAnalytics() {
  const [period, setPeriod] = useState<Period>('30D');
  const [origin, setOrigin] = useState<Origin>('Domestic');
  const { toast, show, dismiss } = useToast();
  const mounted = useMounted();

  const stats = KPIS[period];
  const periodMeta = PERIODS.find((p) => p.value === period)!;
  const series = SERIES[period];
  const scale = stats.revenue / KPIS['1Y'].revenue;
  const attractionRows = ATTRACTIONS.map((a) => ({
    ...a,
    bookings: Math.max(1, Math.round(a.bookings * scale)),
    revenue: a.revenue * scale,
  }));
  const topRevenue = Math.max(...attractionRows.map((a) => a.revenue));
  const totalAttractionRevenue = attractionRows.reduce((t, a) => t + a.revenue, 0);

  const revenueDisplay =
    stats.revenue >= 1_000_000
      ? { value: stats.revenue / 1_000_000, decimals: 2, suffix: 'M' }
      : { value: stats.revenue / 1000, decimals: 1, suffix: 'k' };

  const kpiCards = [
    {
      label: 'Revenue',
      value: <CountUp key={`rev-${period}`} value={revenueDisplay.value} decimals={revenueDisplay.decimals} prefix="₵" suffix={revenueDisplay.suffix} />,
      delta: <Delta value={stats.deltas.revenue} />,
      spark: series.map((p) => p.value),
    },
    {
      label: 'Bookings',
      value: <CountUp key={`bk-${period}`} value={stats.bookings} />,
      delta: <Delta value={stats.deltas.bookings} />,
      spark: series.map((p, i) => p.value * (0.9 + 0.2 * Math.sin(i * 1.3))),
    },
    {
      label: 'Visitors',
      value: <CountUp key={`vs-${period}`} value={stats.visitors} />,
      delta: <Delta value={stats.deltas.visitors} />,
      spark: series.map((p, i) => p.value * (0.95 + 0.15 * Math.cos(i * 0.8))),
    },
    {
      label: 'Conversion',
      value: <CountUp key={`cv-${period}`} value={stats.conversion} decimals={1} suffix="%" />,
      delta: <Delta value={stats.deltas.conversion} unit=" pts" />,
      spark: series.map((_, i) => 18 + Math.sin(i * 0.7) * 0.6 + i * 0.01),
    },
  ];

  function exportReport() {
    downloadCsv(period);
    show(`${periodMeta.long} exported to CSV.`);
  }

  return (
    <PortalShell portal="operator" breadcrumbs={[{ label: 'Analytics' }]}>
      <PageHeading
        eyebrow="Performance"
        title="Analytics"
        description="Revenue, demand and where your visitors come from — across Kakum, the castles and your Volta sites."
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto print:hidden">
            <Segmented
              label="Analytics time range"
              options={PERIODS.map((p) => ({ value: p.value, label: p.label }))}
              value={period}
              onChange={setPeriod}
            />
            <button
              type="button"
              onClick={exportReport}
              aria-label="Export analytics as CSV"
              className="press flex items-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
            >
              <Icon name="download" className="text-[18px]" />
              <span className="hidden sm:inline">Export</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="press hidden items-center gap-2 rounded-xl bg-ink px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-primary sm:flex"
            >
              <Icon name="print" className="text-[18px]" />
              Report
            </button>
          </div>
        }
      />

      {/* KPI strip */}
      <section
        aria-label={`Key metrics, ${periodMeta.long.toLowerCase()}`}
        className="stagger mb-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest lg:grid-cols-4"
      >
        {kpiCards.map((card, index) => (
          <div
            key={card.label}
            style={{ ['--i' as string]: index }}
            className={`flex flex-col justify-between gap-3 p-4 sm:p-5 ${index % 2 === 1 ? 'border-l border-outline-variant/60' : ''} ${
              index >= 2 ? 'border-t border-outline-variant/60 lg:border-t-0' : ''
            } ${index === 2 ? 'lg:border-l' : ''}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium text-on-surface-variant">{card.label}</p>
              {card.delta}
            </div>
            <div className="flex items-end justify-between gap-3">
              <p className="font-display text-[26px] font-medium leading-none tracking-tight text-on-surface sm:text-[32px]">{card.value}</p>
              <span className="hidden sm:block" key={period}>
                <Sparkline values={card.spark} />
              </span>
            </div>
            <p className="text-[12px] text-outline">{periodMeta.compare}</p>
          </div>
        ))}
      </section>

      {/* Revenue + weekday */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="revenue-title"
          className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-6 lg:col-span-8"
          style={{ animationDelay: '120ms' }}
        >
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 id="revenue-title" className="text-[15px] font-semibold text-on-surface">
                Revenue
              </h2>
              <p className="text-[13px] text-on-surface-variant">
                {periodMeta.long} · {period === '1Y' ? 'monthly' : period === '90D' ? 'weekly' : 'daily'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-[12px] text-on-surface-variant" aria-label="Legend">
              <span className="flex items-center gap-1.5">
                <span className="h-[2px] w-4 rounded-full bg-primary" />
                This period
              </span>
              <span className="flex items-center gap-1.5">
                <svg width="16" height="2" aria-hidden="true" className="text-outline">
                  <line x1="0" x2="16" y1="1" y2="1" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
                </svg>
                Previous
              </span>
            </div>
          </div>
          <RevenueChart key={period} data={series} compareLabel="Prev." />
        </section>

        <section
          aria-labelledby="weekday-title"
          className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-6 lg:col-span-4"
          style={{ animationDelay: '180ms' }}
        >
          <h2 id="weekday-title" className="text-[15px] font-semibold text-on-surface">
            Bookings by weekday
          </h2>
          <p className="mb-6 text-[13px] text-on-surface-variant">When guests choose to visit</p>
          <WeekdayBars key={period} bookings={stats.bookings} />
        </section>
      </div>

      {/* Attractions + origin */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="attractions-title"
          className="animate-fade-up overflow-hidden rounded-2xl border border-outline-variant/70 bg-surface-container-lowest lg:col-span-7"
          style={{ animationDelay: '120ms' }}
        >
          <div className="flex items-center justify-between gap-4 p-5 sm:px-6">
            <div>
              <h2 id="attractions-title" className="text-[15px] font-semibold text-on-surface">
                Top attractions
              </h2>
              <p className="text-[13px] text-on-surface-variant">Ranked by revenue, {periodMeta.long.toLowerCase()}</p>
            </div>
            <Link
              href="/operator/attractions"
              className="group flex shrink-0 items-center gap-1 text-[13px] font-medium text-primary"
            >
              All sites
              <Icon name="arrow_forward" className="text-[16px] transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-y border-outline-variant/60">
                  <th scope="col" className="w-10 py-2.5 pl-6 text-[11px] font-semibold uppercase tracking-[0.08em] text-outline">
                    #
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-outline">
                    Attraction
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-outline">
                    Bookings
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-outline">
                    Revenue
                  </th>
                  <th scope="col" className="py-2.5 pl-3 pr-6 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-outline">
                    Change
                  </th>
                </tr>
              </thead>
              <tbody key={period} className="stagger">
                {attractionRows.map((row, index) => (
                  <tr
                    key={row.name}
                    style={{ ['--i' as string]: index }}
                    className="border-b border-outline-variant/40 transition-colors last:border-b-0 hover:bg-surface-container-low"
                  >
                    <td className="tabular py-3.5 pl-6 font-display text-[15px] text-outline">{index + 1}</td>
                    <th scope="row" className="px-3 py-3.5 font-normal">
                      <p className="text-[14px] font-medium text-on-surface">{row.name}</p>
                      <p className="flex items-center gap-1 text-[12px] text-on-surface-variant">
                        {row.region}
                        <span className="text-outline-variant">·</span>
                        <Icon name="star" filled className="text-[13px] text-secondary-container" />
                        <span className="tabular">{row.rating.toFixed(1)}</span>
                      </p>
                    </th>
                    <td className="tabular px-3 py-3.5 text-right text-[14px] text-on-surface">{row.bookings.toLocaleString('en-GH')}</td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="tabular w-16 shrink-0 text-[14px] text-on-surface">{compactCedi(row.revenue)}</span>
                        <span className="h-1.5 w-full min-w-[60px] overflow-hidden rounded-full bg-surface-container">
                          <span
                            className={`block h-full rounded-full transition-[width] duration-1000 ease-out-expo ${index === 0 ? 'bg-primary' : 'bg-primary/55'}`}
                            style={{ width: mounted ? `${(row.revenue / topRevenue) * 100}%` : '0%', transitionDelay: `${200 + index * 70}ms` }}
                          />
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pl-3 pr-6 text-right">
                      <Delta value={row.delta} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile list */}
          <ol key={`m-${period}`} className="stagger divide-y divide-outline-variant/50 border-t border-outline-variant/60 sm:hidden">
            {attractionRows.map((row, index) => (
              <li key={row.name} style={{ ['--i' as string]: index }} className="flex items-center gap-3 px-5 py-3.5">
                <span className="tabular w-4 font-display text-[15px] text-outline">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-on-surface">{row.name}</p>
                  <p className="tabular text-[12px] text-on-surface-variant">
                    {row.bookings.toLocaleString('en-GH')} bookings · {Math.round((row.revenue / totalAttractionRevenue) * 100)}% of revenue
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular text-[14px] font-medium text-on-surface">{compactCedi(row.revenue)}</p>
                  <Delta value={row.delta} />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="origin-title"
          className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-5 sm:p-6 lg:col-span-5"
          style={{ animationDelay: '180ms' }}
        >
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 id="origin-title" className="text-[15px] font-semibold text-on-surface">
                Visitor origin
              </h2>
              <p className="text-[13px] text-on-surface-variant">Where your guests travel from</p>
            </div>
            <Segmented
              size="sm"
              label="Visitor origin"
              options={[
                { value: 'Domestic' as Origin, label: 'Ghana' },
                { value: 'International' as Origin, label: 'Abroad' },
              ]}
              value={origin}
              onChange={setOrigin}
            />
          </div>

          {/* Domestic vs international split */}
          <div className="mb-6">
            <div className="flex h-2 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`${DOMESTIC_SHARE}% domestic, ${100 - DOMESTIC_SHARE}% international visitors`}>
              <span
                className="h-full rounded-l-full bg-primary transition-[width] duration-1000 ease-out-expo"
                style={{ width: mounted ? `${DOMESTIC_SHARE}%` : '0%' }}
              />
              <span className="h-full flex-1 rounded-r-full bg-sand" />
            </div>
            <div className="mt-2 flex justify-between text-[12px]">
              <span className="text-on-surface">
                <span className="tabular font-medium">{DOMESTIC_SHARE}%</span> <span className="text-on-surface-variant">domestic</span>
              </span>
              <span className="text-on-surface">
                <span className="tabular font-medium">{100 - DOMESTIC_SHARE}%</span> <span className="text-on-surface-variant">international</span>
              </span>
            </div>
          </div>

          <ShareBars key={origin} items={ORIGINS[origin]} accentFirst />
        </section>
      </div>

      {/* Acquisition */}
      <section
        aria-labelledby="acquisition-title"
        className="animate-fade-up rounded-2xl border border-outline-variant/70 bg-surface-container-lowest"
        style={{ animationDelay: '120ms' }}
      >
        <div className="p-5 pb-0 sm:px-6">
          <h2 id="acquisition-title" className="text-[15px] font-semibold text-on-surface">
            Acquisition
          </h2>
          <p className="text-[13px] text-on-surface-variant">How guests find you, and how they pay</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="p-5 sm:p-6">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-outline">Traffic sources</h3>
            <ShareBars items={TRAFFIC} accentFirst />
          </div>
          <div className="border-t border-outline-variant/60 p-5 sm:p-6 md:border-l md:border-t-0">
            <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-outline">Payment methods</h3>
            <ShareBars items={PAYMENTS} accentFirst />
            <p className="mt-6 border-t border-outline-variant/50 pt-4 text-[13px] leading-relaxed text-on-surface-variant">
              Two in three guests pay with MoMo. Instant MoMo refunds kept chargebacks at{' '}
              <span className="tabular font-medium text-on-surface">0.2%</span> this season.
            </p>
          </div>
        </div>
      </section>

      <p className="mt-4 text-[12px] text-outline">Demo data · figures in Ghana cedis (GHS) · updated 24 Oct 2024, 09:00</p>

      <Toast toast={toast} onDismiss={dismiss} />
    </PortalShell>
  );
}
