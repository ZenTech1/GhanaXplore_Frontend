'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useAnalyticsInView } from '../shared/AnalyticsUi';

export interface AnalyticsBarItem {
  id: string;
  label: string;
  value: number;
  /** Formatted value shown as the direct label. */
  display: string;
  /** Secondary caption under the label (e.g. capital / anchor attraction). */
  caption?: string;
  /** Optional trailing slot (delta pill etc.). */
  trailing?: ReactNode;
}

interface AnalyticsBarListProps {
  items: AnalyticsBarItem[];
  /** Show 01, 02… rank numbers. */
  ranked?: boolean;
  /** Item id painted in gold (e.g. the leader or a selected region). */
  highlightId?: string;
  /** Max used for scaling; defaults to the largest item. */
  max?: number;
  emptyMessage?: string;
  dense?: boolean;
}

/** Horizontal bars that grow in on scroll; single hue with one gold highlight. */
export function AnalyticsBarList({
  items,
  ranked = false,
  highlightId,
  max,
  emptyMessage = 'Nothing to show.',
  dense = false,
}: AnalyticsBarListProps) {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useAnalyticsInView(ref, 0.15);
  const [hovered, setHovered] = useState<string | null>(null);
  const scale = max ?? Math.max(1, ...items.map((item) => item.value));

  if (items.length === 0) {
    return (
      <ol ref={ref}>
        <li className="py-10 text-center text-[14px] text-on-surface-variant">{emptyMessage}</li>
      </ol>
    );
  }

  return (
    <ol ref={ref} className={dense ? 'space-y-3' : 'space-y-4'}>
      {items.map((item, i) => {
        const pct = Math.max(1.5, (item.value / scale) * 100);
        const gold = item.id === highlightId;
        const dim = hovered !== null && hovered !== item.id;
        return (
          <li
            key={item.id}
            onMouseEnter={() => setHovered(item.id)}
            onMouseLeave={() => setHovered(null)}
            className={`group transition-opacity duration-300 ${dim ? 'opacity-55' : 'opacity-100'}`}
          >
            <div className="mb-1.5 flex items-baseline gap-3">
              {ranked && (
                <span className="w-5 shrink-0 text-[12px] font-medium text-outline tabular">
                  {String(i + 1).padStart(2, '0')}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="text-[14px] font-medium text-on-surface">{item.label}</span>
                {item.caption && (
                  <span className="ml-2 hidden text-[12px] text-outline sm:inline">{item.caption}</span>
                )}
              </span>
              <span className="shrink-0 text-[14px] font-semibold text-on-surface tabular">{item.display}</span>
              {item.trailing && <span className="w-[68px] shrink-0 text-right">{item.trailing}</span>}
            </div>
            <div className={`flex items-center ${ranked ? 'pl-8' : ''}`}>
              <div className={`relative w-full overflow-hidden rounded-full bg-surface-container ${dense ? 'h-1.5' : 'h-2'}`}>
                <div
                  className={`absolute inset-y-0 left-0 rounded-full transition-[width,background-color] duration-[1200ms] ease-out-expo ${
                    gold ? 'bg-secondary-container' : 'bg-primary group-hover:bg-primary-container'
                  }`}
                  style={{
                    width: inView ? `${pct}%` : '0%',
                    transitionDelay: inView ? `${Math.min(i, 12) * 60}ms, 0ms` : '0ms',
                  }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
