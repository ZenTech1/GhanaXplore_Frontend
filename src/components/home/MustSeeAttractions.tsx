'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { Reveal } from '@/components/ui/Reveal';
import { attractionsApi, type ApiAttraction } from '@/lib/api/attractions';
import { useLocaleHref } from './useLocaleHref';

type Attraction = {
  id: string;
  name: string;
  category: string;
  region: string;
  rating: number;
  reviews: number;
  price: number | null;
  duration: string;
  blurb: string;
  image: string;
};

const LEAD: Attraction = {
  id: 'kakum-national-park',
  name: 'Kakum Canopy Walkway',
  category: 'Rainforest',
  region: 'Central Region',
  rating: 4.9,
  reviews: 2184,
  price: 45,
  duration: '2–3 hrs',
  blurb:
    'Seven rope bridges strung 40 metres above one of West Africa’s last stands of primary rainforest. Go at 8am, before the school groups, when the hornbills are still calling.',
  image: '/images/Boti Falls.png',
};

const MORE: Attraction[] = [
  {
    id: 'cape-coast-castle',
    name: 'Cape Coast Castle',
    category: 'Heritage',
    region: 'Central Region',
    rating: 4.8,
    reviews: 1736,
    price: 60,
    duration: '90 min',
    blurb: 'A guided walk through the dungeons and the Door of No Return. Sobering, essential.',
    image: '/images/Elmina Castle.png',
  },
  {
    id: 'mole-national-park',
    name: 'Mole Walking Safari',
    category: 'Wildlife',
    region: 'Savannah Region',
    rating: 4.8,
    reviews: 942,
    price: 80,
    duration: 'Half day',
    blurb: 'On foot with an armed ranger, close enough to hear the elephants drinking.',
    image: '/images/Mole National Park.png',
  },
  {
    id: 'makola-market',
    name: 'Makola Market',
    category: 'Culture',
    region: 'Greater Accra',
    rating: 4.7,
    reviews: 1210,
    price: null,
    duration: 'Flexible',
    blurb: 'Fabric, smoked fish and shea butter in a maze run by the formidable market queens.',
    image: '/images/Lake Volta.png',
  },
];

const THEMES = [
  { label: 'Waterfalls', icon: 'water', iconTone: 'text-ocean' },
  { label: 'Castles & forts', icon: 'fort', iconTone: 'text-brown' },
  { label: 'Food trails', icon: 'restaurant', iconTone: 'text-sunset' },
  { label: 'Festivals', icon: 'celebration', iconTone: 'text-gold-deep' },
  { label: 'Beaches', icon: 'beach_access', iconTone: 'text-ocean-bright' },
];

function Price({ value }: { value: number | null }) {
  if (value === null) return <span className="font-medium text-primary">Free entry</span>;
  return (
    <span className="tabular font-medium text-on-surface">
      ₵{value}
      <span className="font-normal text-on-surface-variant"> / person</span>
    </span>
  );
}

function Rating({ value, reviews, invert = false }: { value: number; reviews: number; invert?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 ${invert ? 'text-white' : 'text-on-surface'}`}>
      <span
        className="material-symbols-outlined text-[16px] text-secondary-container"
        style={{ fontVariationSettings: "'FILL' 1" }}
        aria-hidden="true"
      >
        star
      </span>
      <span className="tabular font-medium">{value.toFixed(1)}</span>
      <span className={`tabular ${invert ? 'text-white/70' : 'text-on-surface-variant'}`}>
        ({reviews.toLocaleString('en-US')})
      </span>
      <span className="sr-only">out of 5 from {reviews} reviews</span>
    </span>
  );
}

function safeImageUrl(url: string | undefined, fallback: string): string {
  if (!url) return encodeURI(fallback);
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return encodeURI(trimmed);
  if (/^https?:\/\//i.test(trimmed) && !trimmed.includes('example.com')) return trimmed;
  return encodeURI(fallback);
}

function mapApiToHighlight(item: ApiAttraction, fallbackImage: string): Attraction {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    region: item.region,
    rating: 4.8,
    reviews: 0,
    price: item.entry_fee_ghs && item.entry_fee_ghs > 0 ? item.entry_fee_ghs : null,
    duration: item.opening_hours || 'Flexible',
    blurb: item.short_description || item.description,
    image: safeImageUrl(item.images?.[0], fallbackImage),
  };
}

export function MustSeeAttractions() {
  const href = useLocaleHref();
  const [lead, setLead] = useState<Attraction>(LEAD);
  const [more, setMore] = useState<Attraction[]>(MORE);

  useEffect(() => {
    const controller = new AbortController();
    attractionsApi
      .list({ per_page: 4, is_available: true, sort_by: 'created_at', sort_order: 'desc' }, controller.signal)
      .then((res) => {
        if (controller.signal.aborted || !res.items?.length) return;
        const [first, ...rest] = res.items;
        if (first) {
          setLead(mapApiToHighlight(first, LEAD.image));
        }
        if (rest.length > 0) {
          setMore(rest.slice(0, 3).map((item, idx) => mapApiToHighlight(item, MORE[idx % MORE.length].image)));
        }
      })
      .catch(() => {
        // Keep curated fallback items if API is unavailable.
      });
    return () => controller.abort();
  }, []);

  return (
    <section aria-labelledby="attractions-title" className="grain relative overflow-hidden bg-sand/70 py-20 md:py-28">
      <div className="kente-rule absolute inset-x-0 top-0 opacity-85" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-container-padding-mobile md:px-10 lg:px-container-padding-desktop">
        <Reveal className="mb-10 flex flex-col gap-4 md:mb-14 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow mb-4 text-brown">The editors&rsquo; shortlist</p>
            <h2
              id="attractions-title"
              className="max-w-2xl font-display text-[34px] font-medium leading-[1.05] tracking-tight text-ink md:text-[52px]"
            >
              Four places we&rsquo;d send our own family first.
            </h2>
          </div>
          <Link
            href={href('/attractions')}
            className="press group inline-flex shrink-0 items-center gap-2 rounded-full border border-brown/20 bg-surface-container-lowest px-5 py-2.5 text-[14px] font-medium text-ink shadow-soft transition-all hover:border-primary hover:text-primary"
          >
            <span>See all 312 sites</span>
            <span
              className="material-symbols-outlined text-[18px] text-primary transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </Link>
        </Reveal>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Lead story */}
          <Reveal as="article" className="lg:col-span-7">
            <Link href={href(`/attractions/${lead.id}`)} className="card-lift group block rounded-3xl border border-outline-variant/70 bg-surface-container-lowest p-3 shadow-card focus-visible:outline-none">
              <div className="img-zoom relative aspect-[4/5] overflow-hidden rounded-2xl bg-surface-container ring-primary/40 ring-offset-2 ring-offset-surface group-focus-visible:ring-2 sm:aspect-[4/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={encodeURI(lead.image)}
                  alt={lead.name}
                  onError={(e) => {
                    const fallback = encodeURI(LEAD.image);
                    if (e.currentTarget.src !== new URL(fallback, window.location.origin).href) {
                      e.currentTarget.src = fallback;
                    }
                  }}
                  className="h-full w-full object-cover"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1 text-[12px] font-semibold text-ink shadow-soft md:left-5 md:top-5">
                  <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">auto_awesome</span>
                  Editor&rsquo;s pick
                </span>
                <div className="absolute inset-x-4 bottom-4 flex items-center justify-between text-[13px] md:inset-x-5 md:bottom-5">
                  <Rating value={lead.rating} reviews={lead.reviews} invert />
                  <span className="inline-flex items-center gap-1 rounded-full bg-ocean-deep/80 px-3 py-1 text-white backdrop-blur-sm">
                    <span className="material-symbols-outlined text-[15px] text-ocean-sky" aria-hidden="true">
                      schedule
                    </span>
                    {lead.duration}
                  </span>
                </div>
              </div>

              <div className="mt-5 grid gap-4 px-2 pb-2 md:grid-cols-[1fr_auto] md:gap-10">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-primary">
                    {lead.category} &middot; {lead.region}
                  </p>
                  <h3 className="mt-2 font-display text-[28px] font-medium leading-tight tracking-tight text-ink md:text-[34px]">
                    <span className="link-underline">{lead.name}</span>
                  </h3>
                  <p className="mt-2.5 max-w-xl text-[15px] leading-relaxed text-on-surface-variant md:text-[16px]">
                    {lead.blurb}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-outline-variant/70 pt-4 text-[15px] md:flex-col md:items-end md:justify-start md:border-l md:border-t-0 md:pl-8 md:pt-1">
                  <span className="flex flex-col md:items-end">
                    <span className="text-[12px] text-on-surface-variant">From</span>
                    <Price value={lead.price} />
                  </span>
                  <CreepyButton
                    asSpan
                    heightClassName="h-[42px]"
                    className="shrink-0 rounded-full"
                    coverClassName="border-transparent bg-ink px-5 text-[14px] font-medium text-white transition-colors duration-300 group-hover:bg-primary"
                  >
                    <span>View &amp; book</span>
                    <span
                      className="material-symbols-outlined text-[18px] text-gold transition-transform duration-300 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </CreepyButton>
                </div>
              </div>
            </Link>
          </Reveal>

          {/* Also worth the drive */}
          <div className="lg:col-span-5">
            <Reveal delay={120}>
              <p className="border-b border-brown/30 pb-3 text-[13px] font-semibold uppercase tracking-[0.16em] text-brown">
                Also worth the drive
              </p>
            </Reveal>
            <ol>
              {more.map((a, i) => (
                <Reveal as="li" key={a.id} delay={180 + i * 90} className="border-b border-outline-variant/80">
                  <Link
                    href={href(`/attractions/${a.id}`)}
                    className="group flex gap-4 rounded-xl px-2 py-5 transition-colors hover:bg-surface-container-lowest/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:gap-5 md:py-6"
                  >
                    <div className="img-zoom relative h-28 w-24 shrink-0 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface-container md:h-32 md:w-28">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={encodeURI(a.image)}
                        alt={a.name}
                        onError={(e) => {
                          const fallback = encodeURI(MORE[i % MORE.length].image);
                          if (e.currentTarget.src !== new URL(fallback, window.location.origin).href) {
                            e.currentTarget.src = fallback;
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sunset">
                        {a.category} &middot; {a.region}
                      </p>
                      <h3 className="mt-1 font-display text-[20px] font-medium leading-snug tracking-tight text-ink md:text-[22px]">
                        <span className="link-underline">{a.name}</span>
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-on-surface-variant">{a.blurb}</p>
                      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-[13px]">
                        <Rating value={a.rating} reviews={a.reviews} />
                        <Price value={a.price} />
                      </div>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </ol>

            <Reveal delay={420} className="mt-8">
              <p className="text-[13px] font-medium text-brown">Or browse by what you&rsquo;re in the mood for</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {THEMES.map((t) => (
                  <li key={t.label}>
                    <Link
                      href={href(`/attractions?q=${encodeURIComponent(t.label)}`)}
                      className="press inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-3.5 py-2 text-[13px] font-medium text-ink shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-surface"
                    >
                      <span className={`material-symbols-outlined text-[18px] ${t.iconTone}`} aria-hidden="true">
                        {t.icon}
                      </span>
                      {t.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
