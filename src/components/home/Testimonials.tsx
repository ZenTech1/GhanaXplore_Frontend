'use client';

import { Reveal } from '@/components/ui/Reveal';
import { TestimonialsCard } from '@/components/ui/TestimonialsCard';

const FEATURED = {
  quote:
    'We lost signal somewhere after Tamale and I honestly panicked. The Savannah pack still had the Larabanga mosque times, the ranger\'s number at Mole, and the price of the tro-tro. That was the moment I stopped worrying.',
  name: 'Daniel Mensah-Bonsu',
  meta: 'Atlanta, GA · first trip home in 14 years',
  trip: 'Mole National Park & Larabanga',
  image: 'https://i.pravatar.cc/150?img=52',
};

const VOICES = [
  {
    quote:
      'Booked the canoe to Nzulezo with MoMo from the bus. When we arrived the guide already had our names. Small thing, but it felt like being expected.',
    name: 'Efua Asante',
    meta: 'Takoradi',
    trip: 'Nzulezo stilt village',
    image: 'https://i.pravatar.cc/150?img=47',
  },
  {
    quote:
      'I teach history and still learned things at Cape Coast. The guide GhanaXplore listed was patient with my students and didn\'t rush the dungeons.',
    name: 'Kwabena Ofori',
    meta: 'Teacher, Koforidua',
    trip: 'Cape Coast Castle',
    image: 'https://i.pravatar.cc/150?img=59',
  },
  {
    quote:
      'Wli at the end of the rainy season, with a guide from Wli-Afegame village. Go to the upper falls. Bring shoes you don\'t love.',
    name: 'Sophie Laurent',
    meta: 'Lyon, France',
    trip: 'Wli Falls, Volta',
    image: 'https://i.pravatar.cc/150?img=25',
  },
];

function Stars({ count = 5 }: { count?: number }) {
  return (
    <span className="inline-flex gap-0.5 text-secondary-container" aria-label={`Rated ${count} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          className="material-symbols-outlined text-[15px]"
          style={{ fontVariationSettings: i < count ? "'FILL' 1" : "'FILL' 0" }}
          aria-hidden="true"
        >
          star
        </span>
      ))}
    </span>
  );
}

function Avatar({ name, image, size = 'md' }: { name: string; image?: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name
    .split(/[\s-]+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

  const sizeClasses = {
    sm: 'h-9 w-9 text-[13px]',
    md: 'h-11 w-11 text-[15px]',
    lg: 'h-14 w-14 text-[17px]',
  };

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-semibold ring-2 ring-gold/40 ${sizeClasses[size]}`}
      style={{ background: 'linear-gradient(135deg, #0b6623, #0369a1)' }}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="text-white">{initials}</span>
      )}
    </span>
  );
}

export function Testimonials() {
  return (
    <section aria-labelledby="voices-title" className="relative overflow-hidden py-20 md:py-28">
      {/* Background texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(234,106,21,0.05) 0%, rgba(3,105,161,0.03) 50%, transparent 100%)',
        }}
      />

      <div className="mx-auto max-w-7xl px-4 md:px-10 lg:px-16">
        {/* Header */}
        <Reveal className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between md:mb-16">
          <div>
            <p className="eyebrow mb-4 text-sunset">What travellers say</p>
            <h2
              id="voices-title"
              className="font-display text-[34px] font-medium leading-[1.05] tracking-tight text-ink md:text-[52px]"
            >
              Stories from the{' '}
              <span className="text-brown">road.</span>
            </h2>
          </div>
          <div className="flex flex-col gap-1 md:items-end">
            <div className="flex items-center gap-2">
              <Stars />
              <span className="tabular text-[20px] font-display font-semibold text-ink">4.8</span>
            </div>
            <p className="text-[14px] text-on-surface-variant">
              Average from <span className="tabular font-medium text-ink">9,412</span> verified reviews
            </p>
          </div>
        </Reveal>

        {/* Mobile stacked testimonial cards */}
        <div className="md:hidden -mx-2">
          <TestimonialsCard
            items={[
              {
                id: 'featured',
                title: `${FEATURED.name} · ${FEATURED.trip}`,
                description: `“${FEATURED.quote}”`,
                image: encodeURI('/images/Mole National Park.png'),
              },
              ...VOICES.map((v, idx) => ({
                id: v.name,
                title: `${v.name} · ${v.trip}`,
                description: `“${v.quote}”`,
                image: encodeURI(
                  idx === 0
                    ? '/images/Lake Volta.png'
                    : idx === 1
                      ? '/images/Elmina Castle.png'
                      : '/images/Wli Falls.png',
                ),
              })),
            ]}
            autoPlay
            autoPlayInterval={4000}
            className="px-2 py-4"
          />
        </div>

        {/* Desktop editorial layout */}
        <div className="hidden md:grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Featured quote */}
          <Reveal as="figure" className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-3xl border border-brown/30 bg-gradient-to-br from-ink via-ink-soft to-brown-deep p-8 shadow-lift md:p-10">
              {/* Decorative corner quote mark */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -top-4 font-display text-[200px] leading-none text-sunset-glow/12 select-none"
              >
                &ldquo;
              </span>

              {/* Stars */}
              <Stars />

              <blockquote className="mt-6 font-display text-[22px] font-normal leading-[1.4] tracking-tight text-white md:text-[28px]">
                &ldquo;{FEATURED.quote}&rdquo;
              </blockquote>

              <figcaption className="mt-8 flex items-center gap-4 border-t border-white/15 pt-6">
                <Avatar name={FEATURED.name} image={FEATURED.image} size="lg" />
                <div>
                  <p className="font-semibold text-white">{FEATURED.name}</p>
                  <p className="text-[13px] text-white/65">{FEATURED.meta}</p>
                  <p className="mt-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-gold">
                    {FEATURED.trip}
                  </p>
                </div>
              </figcaption>
            </div>

            {/* Pull quote decoration */}
            <div className="mt-4 flex items-center gap-3 px-2">
              <div className="kente-rule h-1 w-20 rounded-full" aria-hidden="true" />
              <p className="text-[13px] text-brown italic">
                &ldquo;That was the moment I stopped worrying.&rdquo;
              </p>
            </div>
          </Reveal>

          {/* Voice cards */}
          <ul className="flex flex-col gap-4 lg:col-span-5">
            {VOICES.map((v, i) => (
              <Reveal as="li" key={v.name} delay={120 + i * 90}>
                <figure className="group rounded-2xl border border-outline-variant/75 bg-surface-container-lowest p-6 shadow-soft transition-all duration-500 ease-out-expo hover:-translate-y-1 hover:border-primary/30 hover:shadow-card">
                  <div className="flex items-start justify-between gap-4">
                    <Stars />
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        i === 0
                          ? 'bg-ocean-tint text-ocean'
                          : i === 1
                            ? 'bg-brown-tint text-brown'
                            : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {v.trip}
                    </span>
                  </div>
                  <blockquote className="mt-4 text-[15px] leading-relaxed text-on-surface">
                    &ldquo;{v.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-4 flex items-center gap-3">
                    <Avatar name={v.name} image={v.image} size="sm" />
                    <div className="text-[13px]">
                      <span className="font-medium text-ink">{v.name}</span>
                      <span className="text-on-surface-variant"> &middot; {v.meta}</span>
                    </div>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </ul>
        </div>

        {/* Summary stats bar */}
        <Reveal className="mt-14 grid grid-cols-2 gap-4 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-6 shadow-soft md:grid-cols-4 md:gap-0 md:divide-x md:divide-outline-variant/70">
          {[
            { value: '9,412', label: 'Reviews', icon: 'rate_review', iconCls: 'text-ocean' },
            { value: '98%', label: 'Would recommend', icon: 'thumb_up', iconCls: 'text-primary' },
            { value: '4.9★', label: 'Guide quality', icon: 'badge', iconCls: 'text-gold-deep' },
            { value: '<1hr', label: 'Support response', icon: 'support_agent', iconCls: 'text-sunset' },
          ].map((stat, i) => (
            <div key={i} className="flex flex-col items-center gap-1 md:px-6">
              <span className={`material-symbols-outlined text-[22px] ${stat.iconCls}`} aria-hidden="true">{stat.icon}</span>
              <span className="tabular font-display text-[22px] font-medium text-ink">{stat.value}</span>
              <span className="text-[12px] text-on-surface-variant">{stat.label}</span>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
