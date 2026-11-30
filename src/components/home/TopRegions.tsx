'use client';

import Link from 'next/link';
import { Reveal } from '@/components/ui/Reveal';
import { useLocaleHref } from './useLocaleHref';

const REGIONS = [
  {
    id: 'greater-accra',
    name: 'Greater Accra',
    mood: 'Atlantic Coast',
    moodCls: 'bg-ocean text-white',
    tagline: 'Black Star Square at dawn, Osu nightlife and Atlantic breezes.',
    highlights: ['Independence Square', 'Osu', 'Labadi Beach'],
    sites: 64,
    image: '/images/Independence Square.png',
    col: 'md:col-span-7',
    height: 'md:h-[520px]',
  },
  {
    id: 'ashanti',
    name: 'Ashanti',
    mood: 'Royal Gold & Kente',
    moodCls: 'bg-gold text-ink',
    tagline: 'The Asantehene’s palace, royal regalia and centuries of Ashanti heritage.',
    highlights: ['Manhyia Palace', 'Bonwire', 'Kejetia'],
    sites: 41,
    image: '/images/Manhyia Palace Museum.png',
    col: 'md:col-span-5 md:mt-16',
    height: 'md:h-[520px]',
  },
  {
    id: 'volta',
    name: 'Volta',
    mood: 'Emerald Highlands',
    moodCls: 'bg-primary text-white',
    tagline: 'West Africa’s tallest waterfall, forest trails and misty mountain valleys.',
    highlights: ['Wli Falls', 'Mount Afadja', 'Tafi Atome'],
    sites: 38,
    image: '/images/Wli Falls.png',
    col: 'md:col-span-5 md:-mt-16',
    height: 'md:h-[440px]',
  },
  {
    id: 'savannah',
    name: 'Savannah',
    mood: 'Sunset Plains',
    moodCls: 'bg-sunset text-white',
    tagline: 'Elephants at the waterhole and a mud-and-stick mosque older than Kumasi.',
    highlights: ['Mole National Park', 'Larabanga', 'Damongo'],
    sites: 22,
    image: '/images/Mole National Park.png',
    col: 'md:col-span-7',
    height: 'md:h-[440px]',
  },
];

export function TopRegions() {
  const href = useLocaleHref();

  return (
    <section aria-labelledby="regions-title" className="py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-container-padding-mobile md:px-10 lg:px-container-padding-desktop">
        <Reveal className="mb-10 grid gap-6 md:mb-14 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className="eyebrow mb-4 text-ocean">Where to begin</p>
            <h2
              id="regions-title"
              className="font-display text-[34px] font-medium leading-[1.05] tracking-tight text-ink md:text-[52px]"
            >
              Sixteen regions.
              <br />
              <span className="text-brown">Start with these four.</span>
            </h2>
          </div>
          <div className="flex flex-col gap-4 md:col-span-5 md:items-end md:text-right">
            <p className="max-w-sm text-[15px] leading-relaxed text-on-surface-variant">
              Most first trips trace the same arc &mdash; ocean coast, forest kingdom, misty highlands, then north to the sunset savannah.
            </p>
            <Link
              href={href('/attractions')}
              className="press group inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 text-[13.5px] font-medium text-ink shadow-soft transition-all hover:border-primary hover:text-primary"
            >
              Browse all 16 regions
              <span
                className="material-symbols-outlined text-[18px] text-primary transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </Link>
          </div>
        </Reveal>
      </div>

      {/* Horizontal scroll on mobile, asymmetric editorial grid from md */}
      <ul className="hide-scrollbar mx-auto flex max-w-7xl snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-container-padding-mobile px-container-padding-mobile pb-2 md:grid md:grid-cols-12 md:gap-x-6 md:gap-y-14 md:overflow-visible md:px-10 md:pb-0 lg:px-container-padding-desktop">
        {REGIONS.map((region, i) => (
          <Reveal
            as="li"
            key={region.id}
            delay={(i % 2) * 110}
            className={`w-[80%] shrink-0 snap-start xs:w-[60%] md:w-auto ${region.col}`}
          >
            <Link
              href={href(`/attractions?q=${encodeURIComponent(region.name)}`)}
              className="group block focus-visible:outline-none"
            >
              <div
                className={`img-zoom relative aspect-[4/5] overflow-hidden rounded-3xl border border-outline-variant/50 bg-surface-container shadow-card ring-primary/40 ring-offset-2 ring-offset-surface transition-shadow duration-500 group-hover:shadow-lift group-focus-visible:ring-2 md:aspect-auto ${region.height}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={encodeURI(region.image)}
                  alt={`${region.name} Region`}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-ink/20"
                />
                <div className="absolute inset-x-5 top-5 flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] shadow-soft ${region.moodCls}`}>
                    {region.mood}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-lowest/95 px-3 py-1 text-[12px] font-semibold text-ink shadow-soft backdrop-blur-sm">
                    <span className="tabular">{region.sites}</span> sites
                  </span>
                </div>
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 md:inset-x-7 md:bottom-7">
                  <div>
                    <span className="tabular mb-1.5 block text-[11px] font-semibold tracking-[0.18em] text-gold">
                      {String(i + 1).padStart(2, '0')} / 16
                    </span>
                    <h3 className="font-display text-[28px] font-medium leading-none tracking-tight text-white md:text-[40px]">
                      {region.name}
                    </h3>
                  </div>
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink shadow-soft transition-all duration-500 ease-out-expo group-hover:-rotate-45 group-hover:bg-gold"
                  >
                    <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                  </span>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-1.5 md:flex-row md:items-baseline md:justify-between md:gap-6">
                <p className="text-[15px] font-medium leading-snug text-ink md:max-w-sm">{region.tagline}</p>
                <p className="text-[13px] font-medium text-brown md:shrink-0">{region.highlights.join(' · ')}</p>
              </div>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
