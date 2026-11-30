'use client';

import { CountUp } from '@/components/ui/CountUp';
import { Reveal } from '@/components/ui/Reveal';

const STATS = [
  { value: 312, suffix: '', label: 'GTA-verified sites', note: 'Inspected, licensed, listed', icon: 'verified', badgeCls: 'bg-primary/10 text-primary' },
  { value: 16, suffix: '', label: 'Regions covered', note: 'Atlantic coast to savannah', icon: 'map', badgeCls: 'bg-ocean-tint text-ocean' },
  { value: 4.8, decimals: 1, suffix: '', label: 'Average traveller rating', note: 'From 9,400+ reviews', icon: 'star', badgeCls: 'bg-gold-tint text-gold-deep' },
  { value: 1200, suffix: '+', label: 'Local guides & hosts', note: 'Paid directly via MoMo', icon: 'group', badgeCls: 'bg-sunset-tint text-sunset' },
];

export function TrustStrip() {
  return (
    <section aria-label="GhanaXplore at a glance" className="relative overflow-hidden">
      {/* Subtle 7-color ambient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,102,35,0.04) 0%, rgba(3,105,161,0.03) 45%, rgba(234,106,21,0.04) 100%)',
        }}
      />

      <div className="mx-auto max-w-7xl px-4 md:px-10 lg:px-16">
        <Reveal className="flex flex-col gap-8 border-b border-outline-variant/70 py-10 md:py-12 lg:flex-row lg:items-stretch lg:gap-0">
          {/* GTA badge */}
          <div className="flex items-center gap-4 rounded-2xl border border-gold/40 bg-surface-container-lowest px-6 py-5 shadow-soft lg:mr-12 lg:w-72 lg:shrink-0">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-primary/25 bg-primary/10 text-primary">
              <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                verified
              </span>
            </span>
            <div>
              <p className="text-[12px] font-medium text-brown">Official listing partner of the</p>
              <p className="font-display text-[16px] font-semibold text-ink">Ghana Tourism Authority</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
                License #GTA-2024-001
              </p>
            </div>
          </div>

          {/* Stats */}
          <dl className="grid flex-1 grid-cols-2 gap-6 md:grid-cols-4">
            {STATS.map((s, i) => (
              <div
                key={s.label}
                className={`group flex flex-col gap-2.5 border-outline-variant/70 md:px-6 ${i > 0 ? 'md:border-l' : ''} ${i === 2 ? 'border-l border-t border-t-outline-variant/70 pt-6 md:border-t-0 md:pt-0' : ''} ${i === 3 ? 'border-l pt-6 md:pt-0' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${s.badgeCls}`}>
                    <span
                      className="material-symbols-outlined text-[19px]"
                      style={{ fontVariationSettings: s.icon === 'star' ? "'FILL' 1" : "'FILL' 0" }}
                      aria-hidden="true"
                    >
                      {s.icon}
                    </span>
                  </span>
                </div>
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="block font-display text-[36px] font-medium leading-none tracking-tight text-ink md:text-[44px]">
                    <CountUp value={s.value} decimals={s.decimals ?? 0} suffix={s.suffix} />
                  </span>
                  <span className="mt-1.5 block text-[13px] font-semibold text-on-surface">{s.label}</span>
                  <span className="block text-[12px] text-on-surface-variant">{s.note}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
