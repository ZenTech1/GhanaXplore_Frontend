'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAnalyticsInView } from '../shared/AnalyticsUi';

export interface AnalyticsTrendPoint {
  label: string;
  value: number;
  previous?: number;
}

interface AnalyticsTrendChartProps {
  data: AnalyticsTrendPoint[];
  /** Formats values for the axis and tooltip. */
  format: (value: number) => string;
  /** Compact axis formatter (defaults to `format`). */
  formatAxis?: (value: number) => string;
  seriesLabel: string;
  previousLabel?: string;
  height?: number;
  /** Changing this key replays the draw-in animation. */
  animationKey?: string;
  ariaLabel: string;
}

const PAD = { top: 18, right: 52, bottom: 30, left: 46 };

function niceMax(value: number) {
  if (value <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const steps = [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const n = value / exp;
  return (steps.find((s) => s >= n) ?? 10) * exp;
}

/**
 * Single-measure line chart (current period vs. prior period in neutral grey).
 * Pure SVG; measures its container so strokes and labels never distort.
 */
export function AnalyticsTrendChart({
  data,
  format,
  formatAxis = format,
  seriesLabel,
  previousLabel,
  height = 280,
  animationKey = 'default',
  ariaLabel,
}: AnalyticsTrendChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useAnalyticsInView(wrapRef, 0.3);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);
  const [drawn, setDrawn] = useState(false);
  const clipId = useId().replace(/:/g, '');

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Replay draw-in whenever the series changes.
  useEffect(() => {
    if (!inView) return;
    setDrawn(false);
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setDrawn(true)));
    return () => cancelAnimationFrame(frame);
  }, [inView, animationKey]);

  const compact = width < 520;
  const pad = compact ? { ...PAD, left: 40, right: 14 } : PAD;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const max = useMemo(
    () => niceMax(Math.max(...data.map((d) => Math.max(d.value, d.previous ?? 0)))),
    [data],
  );
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const x = (i: number) => pad.left + (data.length === 1 ? innerW / 2 : (i * innerW) / (data.length - 1));
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;

  const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;
  const hasPrevious = data.some((d) => d.previous !== undefined);
  const prevLine = hasPrevious
    ? data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.previous ?? 0).toFixed(1)}`).join(' ')
    : '';

  const peakIndex = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const last = data.length - 1;
  const point = active !== null ? data[active] : null;

  function indexFromClientX(clientX: number) {
    const bounds = wrapRef.current?.getBoundingClientRect();
    if (!bounds) return null;
    const rel = clientX - bounds.left - pad.left;
    const i = Math.round((rel / innerW) * (data.length - 1));
    return Math.min(data.length - 1, Math.max(0, i));
  }

  const tooltipLeft = active !== null ? Math.min(Math.max(x(active), 90), width - 90) : 0;

  return (
    <div
      ref={wrapRef}
      className="relative w-full select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-xl"
      style={{ height }}
      tabIndex={0}
      role="group"
      aria-label={`${ariaLabel}. Use left and right arrow keys to inspect months.`}
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          setActive((current) => {
            const base = current ?? (event.key === 'ArrowRight' ? -1 : data.length);
            return Math.min(data.length - 1, Math.max(0, base + (event.key === 'ArrowRight' ? 1 : -1)));
          });
        } else if (event.key === 'Escape') setActive(null);
      }}
      onBlur={() => setActive(null)}
      onPointerMove={(event) => setActive(indexFromClientX(event.clientX))}
      onPointerLeave={() => setActive(null)}
    >
      <svg width={width} height={height} className="block overflow-visible" aria-hidden="true">
        <defs>
          <clipPath id={`reveal-${clipId}`}>
            <rect
              x={0}
              y={0}
              height={height}
              width={drawn ? width : 0}
              style={{ transition: drawn ? 'width 1600ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none' }}
            />
          </clipPath>
        </defs>

        {/* Gridlines + y axis */}
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y(tick)}
              y2={y(tick)}
              className={tick === 0 ? 'stroke-outline-variant' : 'stroke-outline-variant/50'}
              strokeDasharray={tick === 0 ? undefined : '2 4'}
            />
            <text
              x={pad.left - 10}
              y={y(tick)}
              dy="0.32em"
              textAnchor="end"
              className="fill-outline text-[11px] tabular"
            >
              {formatAxis(tick)}
            </text>
          </g>
        ))}

        {/* X labels */}
        {data.map((d, i) =>
          compact && i % 2 === 1 && i !== last ? null : (
            <text
              key={d.label}
              x={x(i)}
              y={height - 8}
              textAnchor="middle"
              className={`text-[11px] transition-colors ${active === i ? 'fill-on-surface font-medium' : 'fill-outline'}`}
            >
              {d.label}
            </text>
          ),
        )}

        {/* Prior period */}
        {hasPrevious && (
          <path
            d={prevLine}
            fill="none"
            className="stroke-outline transition-opacity duration-700"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            strokeLinecap="round"
            opacity={drawn ? 0.7 : 0}
          />
        )}

        {/* Current series */}
        <g clipPath={`url(#reveal-${clipId})`}>
          <path d={area} className="fill-primary" opacity={0.07} />
          <path
            d={line}
            fill="none"
            className="stroke-primary"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>

        {/* Peak highlight in gold */}
        <g
          className="transition-opacity duration-500"
          style={{ transitionDelay: drawn ? '1100ms' : '0ms' }}
          opacity={drawn ? 1 : 0}
        >
          <circle cx={x(peakIndex)} cy={y(data[peakIndex].value)} r={9} className="fill-secondary-container" opacity={0.35} />
          <circle cx={x(peakIndex)} cy={y(data[peakIndex].value)} r={4.5} className="fill-secondary-container stroke-surface-container-lowest" strokeWidth={2} />
          {active === null && (
            <text
              x={x(peakIndex)}
              y={y(data[peakIndex].value) - 16}
              textAnchor="middle"
              className="fill-on-surface text-[11px] font-semibold tabular"
            >
              Peak · {format(data[peakIndex].value)}
            </text>
          )}
        </g>

        {/* Direct series labels at line ends */}
        {!compact && (
          <g className="transition-opacity duration-500" opacity={drawn ? 1 : 0} style={{ transitionDelay: drawn ? '1300ms' : '0ms' }}>
            <text x={x(last) + 8} y={y(data[last].value)} dy="0.32em" className="fill-on-surface text-[11px] font-semibold">
              {seriesLabel}
            </text>
            {hasPrevious && previousLabel && (
              <text x={x(last) + 8} y={y(data[last].previous ?? 0)} dy="0.32em" className="fill-outline text-[11px]">
                {previousLabel}
              </text>
            )}
          </g>
        )}

        {/* Hover crosshair */}
        {active !== null && point && (
          <g>
            <line
              x1={x(active)}
              x2={x(active)}
              y1={pad.top}
              y2={y(0)}
              className="stroke-on-surface/25"
              strokeWidth={1}
            />
            {point.previous !== undefined && (
              <circle cx={x(active)} cy={y(point.previous)} r={3.5} className="fill-surface-container-lowest stroke-outline" strokeWidth={1.5} />
            )}
            <circle cx={x(active)} cy={y(point.value)} r={5} className="fill-primary stroke-surface-container-lowest" strokeWidth={2} />
          </g>
        )}
      </svg>

      {/* Tooltip */}
      {active !== null && point && (
        <div
          className="pointer-events-none absolute z-10 w-[168px] -translate-x-1/2 rounded-xl border border-outline-variant/70 bg-surface-container-lowest px-3 py-2.5 shadow-card"
          style={{ left: tooltipLeft, top: Math.max(0, y(point.value) - 92) }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-outline">{point.label}</p>
          <p className="mt-1 flex items-center justify-between gap-2 text-[13px]">
            <span className="flex items-center gap-1.5 text-on-surface-variant">
              <span className="h-0.5 w-3 rounded-full bg-primary" />
              {seriesLabel}
            </span>
            <span className="font-semibold text-on-surface tabular">{format(point.value)}</span>
          </p>
          {point.previous !== undefined && (
            <p className="mt-0.5 flex items-center justify-between gap-2 text-[13px]">
              <span className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="h-0 w-3 border-t border-dashed border-outline" />
                {previousLabel}
              </span>
              <span className="text-on-surface-variant tabular">{format(point.previous)}</span>
            </p>
          )}
          {point.previous !== undefined && point.previous > 0 && (
            <p className="mt-1.5 border-t border-outline-variant/60 pt-1.5 text-[12px] text-on-surface-variant tabular">
              {point.value >= point.previous ? '+' : ''}
              {(((point.value - point.previous) / point.previous) * 100).toFixed(1)}% year on year
            </p>
          )}
        </div>
      )}
    </div>
  );
}
