'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { useLocaleHref } from './useLocaleHref';

// Put the compressed video and a poster frame in /public/videos/
const HERO_VIDEO = '/videos/hero.mp4';
const HERO_POSTER = '/videos/hero-poster.jpg';

const REGIONS = [
  'Greater Accra',
  'Ashanti',
  'Central',
  'Western',
  'Western North',
  'Eastern',
  'Volta',
  'Oti',
  'Bono',
  'Bono East',
  'Ahafo',
  'Northern',
  'Savannah',
  'North East',
  'Upper East',
  'Upper West',
];

const SUGGESTIONS = ['Wli Falls', 'Cape Coast Castle', 'Mole safari', 'Nzulezo stilt village'];

const HEADLINE = ['Your local guide,', 'to the heart of', 'Ghana'];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

// Floating orbs for atmospheric sunset, ocean & lush forest depth
const ORBS = [
  { size: 360, x: 16, y: 22, opacity: 0.16, delay: 0, color: 'rgba(234, 106, 21, 0.55)' },
  { size: 280, x: 78, y: 58, opacity: 0.16, delay: 2, color: 'rgba(2, 132, 199, 0.5)' },
  { size: 220, x: 84, y: 18, opacity: 0.14, delay: 4, color: 'rgba(245, 183, 0, 0.55)' },
  { size: 260, x: 48, y: 78, opacity: 0.14, delay: 1, color: 'rgba(11, 102, 35, 0.55)' },
];

export function HeroSection() {
  const router = useRouter();
  const href = useLocaleHref();
  const [region, setRegion] = useState('');
  const [query, setQuery] = useState('');
  const [isPending, startTransition] = useTransition();

  const go = (q: string, r: string) => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (r) params.set('region', slugify(r));
    const qs = params.toString();
    startTransition(() => {
      router.push(href('/attractions') + (qs ? `?${qs}` : ''));
    });
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    go(query, region);
  };

  return (
    <section aria-labelledby="hero-title" className="px-2 pb-2 pt-1 sm:px-3 md:px-4">
      <div className="relative isolate flex min-h-[calc(100svh-84px)] flex-col justify-end overflow-hidden rounded-[1.5rem] border border-ink/10 bg-ink shadow-lift md:h-[calc(100svh-104px)] md:min-h-[660px] md:max-h-[920px] md:rounded-[2.25rem]">
        {/* Background video */}
        <div className="absolute inset-0 -z-20 overflow-hidden bg-[radial-gradient(circle_at_70%_30%,#074c73,#0b6623_48%,#0d120e_90%)]">
          <video
            src={HERO_VIDEO}
            poster={HERO_POSTER}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            tabIndex={-1}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover motion-reduce:hidden"
          />
        </div>

        {/* Multi-layered editorial gradient overlays (black base + sunset & ocean atmospheric washes) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/45 to-ink/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-ink/75 via-brown-deep/20 to-ocean-deep/20 md:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-ink/90 via-transparent to-transparent"
        />

        {/* Floating luminous orbs */}
        {ORBS.map((orb, i) => (
          <div
            key={i}
            aria-hidden="true"
            className="pointer-events-none absolute -z-10 rounded-full"
            style={{
              width: orb.size,
              height: orb.size,
              left: `${orb.x}%`,
              top: `${orb.y}%`,
              opacity: orb.opacity,
              background: `radial-gradient(circle, ${orb.color}, transparent 70%)`,
              animation: `float ${8 + orb.delay}s ease-in-out infinite`,
              animationDelay: `${orb.delay}s`,
              transform: 'translate(-50%, -50%)',
              filter: 'blur(44px)',
            }}
          />
        ))}

        {/* Top meta row */}
        <div
          className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-5 text-[12px] text-white/85 md:px-12 md:pt-8 lg:px-16"
          style={{ opacity: 0, animation: 'hero-rise 0.9s cubic-bezier(0.16, 1, 0.3, 1) 700ms forwards' }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-ink/45 px-3.5 py-1.5 backdrop-blur-md">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sunset-glow opacity-80" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
            </span>
            <span className="ghana-gradient-text font-semibold">Akwaaba</span>
            <span className="text-white/50">&mdash;</span>
            <span className="text-white/80">welcome to Ghana</span>
          </span>
          <div className="hidden items-center gap-2.5 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ocean-sky/30 bg-ocean-deep/45 px-3 py-1.5 text-[11px] font-medium text-ocean-tint backdrop-blur-md">
              <span className="material-symbols-outlined text-[14px] text-ocean-sky" aria-hidden="true">waves</span>
              Gulf of Guinea Coast
            </span>
            <span className="tabular rounded-full border border-white/15 bg-ink/45 px-3 py-1.5 tracking-wide text-white/80 backdrop-blur-md">
              5&deg;33&prime;N &nbsp;0&deg;12&prime;W &nbsp;&middot;&nbsp; Accra
            </span>
          </div>
        </div>

        {/* Badge strip — color-coded trust indicators */}
        <div
          className="absolute right-5 top-20 hidden flex-col gap-2.5 md:flex md:right-12 lg:right-16"
          style={{ opacity: 0, animation: 'hero-rise 0.9s cubic-bezier(0.16, 1, 0.3, 1) 1000ms forwards' }}
        >
          {[
            { icon: 'verified', text: 'GTA Verified', tone: 'border-primary-fixed/30 bg-ink/50 text-white', iconTone: 'text-primary-fixed' },
            { icon: 'offline_bolt', text: 'Works Offline', tone: 'border-ocean-sky/30 bg-ink/50 text-white', iconTone: 'text-ocean-sky' },
            { icon: 'payments', text: 'MoMo & Cards', tone: 'border-sunset-glow/30 bg-ink/50 text-white', iconTone: 'text-sunset-glow' },
          ].map((badge) => (
            <span
              key={badge.icon}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11.5px] font-medium backdrop-blur-md transition-transform duration-300 hover:-translate-x-1 ${badge.tone}`}
            >
              <span className={`material-symbols-outlined text-[15px] ${badge.iconTone}`} aria-hidden="true" style={{ fontVariationSettings: "'FILL' 1" }}>
                {badge.icon}
              </span>
              {badge.text}
            </span>
          ))}
        </div>

        <div className="px-5 pb-7 pt-20 sm:pt-24 md:px-12 md:pb-12 md:pt-28 lg:px-16 lg:pb-14">
          <h1
            id="hero-title"
            className="max-w-4xl font-display text-[36px] font-medium leading-[0.98] tracking-tight text-white drop-shadow-[0_4px_24px_rgba(13,18,14,0.45)] xs:text-[50px] sm:text-[62px] md:text-[74px] lg:text-[58px]"
          >
            {HEADLINE.map((line, i) => (
              <span
                key={line}
                style={{
                  display: 'block',
                  overflow: 'hidden',
                  paddingBottom: '0.08em',
                  marginBottom: '-0.08em',
                }}
              >
                <span
                  style={{
                    display: 'block',
                    transform: 'translate3d(0, 105%, 0)',
                    animation: `hero-line-in 1.15s cubic-bezier(0.16, 1, 0.3, 1) ${200 + i * 110}ms forwards`,
                  }}
                  className={i === HEADLINE.length - 1 ? 'sunset-text italic' : undefined}
                >
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <p
            className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/85 md:mt-6 md:text-[18px]"
            style={{ opacity: 0, animation: 'hero-rise 0.9s cubic-bezier(0.16, 1, 0.3, 1) 550ms forwards' }}
          >
            From the rainforest canopy at Kakum to sunlit Atlantic forts and golden savannah trails &mdash; every site
            verified by the Ghana Tourism Authority, bookable with MoMo, and readable offline.
          </p>

          {/* Search pill */}
          <form
            role="search"
            onSubmit={handleSearch}
            className="mt-7 flex max-w-3xl flex-col rounded-2xl border border-white/25 bg-surface-container-lowest/95 p-1.5 shadow-lift backdrop-blur-md md:mt-8 md:flex-row md:items-center md:rounded-full"
            style={{ opacity: 0, animation: 'hero-rise 0.9s cubic-bezier(0.16, 1, 0.3, 1) 700ms forwards' }}
          >
            <label className="group relative flex flex-1 cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 transition-colors focus-within:bg-ocean-tint/40 hover:bg-surface-container-low md:rounded-full md:pl-6">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ocean-tint text-ocean">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  location_on
                </span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brown">Where</span>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="-ml-0.5 w-full cursor-pointer appearance-none truncate border-none bg-transparent p-0 pr-6 text-[15px] font-medium text-ink focus:outline-none focus:ring-0"
                >
                  <option value="">Anywhere in Ghana</option>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r} Region
                    </option>
                  ))}
                </select>
              </span>
              <span
                className="material-symbols-outlined pointer-events-none absolute right-4 text-[20px] text-outline"
                aria-hidden="true"
              >
                expand_more
              </span>
            </label>

            <span className="mx-4 h-px bg-outline-variant/70 md:mx-0 md:h-9 md:w-px" aria-hidden="true" />

            <label className="flex flex-1 cursor-text items-center gap-3 rounded-xl px-4 py-2.5 transition-colors focus-within:bg-sunset-tint/40 hover:bg-surface-container-low md:rounded-full md:pl-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sunset-tint text-sunset">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  explore
                </span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brown">What</span>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Waterfalls, castles, beaches"
                  className="w-full border-none bg-transparent p-0 text-[15px] font-medium text-ink placeholder:font-normal placeholder:text-outline focus:outline-none focus:ring-0"
                />
              </span>
            </label>

            <CreepyButton
              type="submit"
              disabled={isPending}
              heightClassName="h-12 md:h-14"
              className="mt-1.5 shrink-0 rounded-xl md:ml-1 md:mt-0 md:rounded-full"
              coverClassName="border-transparent bg-primary px-6 text-[15px] font-semibold text-white shadow-soft group-hover:bg-primary-container md:px-7"
            >
              <span
                className={`material-symbols-outlined text-[20px] text-gold ${isPending ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                {isPending ? 'progress_activity' : 'search'}
              </span>
              <span aria-live="polite">{isPending ? 'Searching…' : 'Explore'}</span>
            </CreepyButton>
          </form>

          {/* Quick suggestions */}
          <div
            className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-white/80 md:mt-5"
            style={{ opacity: 0, animation: 'hero-rise 0.9s cubic-bezier(0.16, 1, 0.3, 1) 850ms forwards' }}
          >
            <span className="mr-1 text-white/60">Trending:</span>
            {SUGGESTIONS.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => go(s, '')}
                className={`press rounded-full border border-white/20 bg-ink/45 px-3.5 py-1 text-white/95 backdrop-blur-md transition-all duration-300 hover:border-gold/70 hover:bg-gold hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                  i > 2 ? 'hidden sm:inline-flex' : ''
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Stats strip at bottom */}
          <div
            className="mt-6 hidden items-center justify-between border-t border-white/15 pt-5 md:flex"
            style={{ opacity: 0, animation: 'hero-rise 0.9s cubic-bezier(0.16, 1, 0.3, 1) 950ms forwards' }}
          >
            <div className="flex items-center gap-7">
              {[
                { value: '312+', label: 'Verified sites', tone: 'text-primary-fixed' },
                { value: '16', label: 'Regions', tone: 'text-ocean-sky' },
                { value: '4.8★', label: 'Average rating', tone: 'text-gold' },
                { value: 'MoMo', label: 'Instant booking', tone: 'text-sunset-glow' },
              ].map((stat, i) => (
                <div key={i} className={`text-[13px] ${i > 0 ? 'border-l border-white/15 pl-7' : ''}`}>
                  <span className={`tabular block font-display text-[17px] font-semibold ${stat.tone}`}>{stat.value}</span>
                  <span className="text-white/65">{stat.label}</span>
                </div>
              ))}
            </div>
            <a
              href="#regions-title"
              className="group inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[12px] text-white/80 backdrop-blur-sm transition-colors hover:border-gold/50 hover:text-white"
            >
              Scroll to discover
              <span className="material-symbols-outlined text-[16px] text-gold transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden="true">
                south
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
