'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Reveal } from '@/components/ui/Reveal';
import { useLocaleHref } from './useLocaleHref';

const EXPERIENCES = [
  {
    id: 'pottery',
    title: 'Pottery with the women of Pankrono',
    host: 'Hosted by Auntie Akosua',
    hostNote: 'Potter for 31 years',
    place: 'Pankrono, Ashanti',
    description:
      'Coil, burnish and fire a pot the way her grandmother taught her — then eat fufu in the family compound while it cools.',
    price: 150,
    duration: '3 hrs',
    group: 'Up to 6',
    query: 'Pottery Pankrono',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDsNVeCiSDlH2a1dU9LFnOakELtIjkX_7kO03Y8n1yqarwxnlxXeo8_JiO26G13-PPpV1R6_Z-mdDHvNsfcqDdWCRD-zkUzvm1Ui9-gcW_2USpJbNziLjKlbdEQV_7_fbe6E-nfg20Hz9ZQpVrOnSqjGmXJmF02vTNIoJ8lB2GFydWB_zl4hNsQG4ZK1_X5f-AULFzSZ_RMYXcNvXppPgqiQQ8opnlt9v4ebIRpDaZ9rEgtvgIXqNGJQqQCzcLI63_BJk1n3tstejn5',
  },
  {
    id: 'fishing',
    title: 'Dawn with the Jamestown fishermen',
    host: 'Hosted by Nii Armah',
    hostNote: 'Third-generation fisherman',
    place: 'Jamestown, Accra',
    description:
      'Help haul the nets at 5:30am beside the lighthouse, then breakfast on kenkey and fried red fish from the morning’s catch.',
    price: 85,
    duration: '2.5 hrs',
    group: 'Up to 8',
    query: 'Jamestown fishing',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAEA1UsgQSFoCa6pJAgMe1rTKEDAFxR3TbgaFPaThXpJCR5yMLOrKdSxJNb3mMHdRj5UtESH5Zx2A_tM-acZGYZEq1c4Vd8MqO3GZal37Bo-BksS_ReGHfFpu-IlaRlKmG9P8B1beN_ZGPKrXYyTUJG-kn0tkT-A9ouUUMLzlBFS3osirM6azxgdlqLMEPytSKrhGBdSzZV5xNBLG6N03aqTTlpsQnIdExA__DONnbnuX3uqZupt2nzDm1h8cQYVGKLPAPXlviJvjOv',
  },
  {
    id: 'jollof',
    title: 'Backyard jollof in Osu',
    host: 'Hosted by Maame Esi',
    hostNote: 'Runs a chop bar on Oxford St.',
    place: 'Osu, Accra',
    description:
      'Smoky, party-style jollof over firewood, shito from scratch, and a strong opinion about Nigerian jollof you are free to disagree with.',
    price: 200,
    duration: '3.5 hrs',
    group: 'Up to 10',
    query: 'Jollof Osu',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDy7epCRO5lFynJ7efATS7Cx2wAJX76tXIugrKR-c-LAVQjdB27Xqt0GShqJN9dzfxQoqYY35t9n6j9QlARcxtGSRkXCrA_CoaSFmjlQkKrUSkHXYpC15axlyQaU8xeuonJPL-e3zPRe3dtOYTH5OIdFV9QbQLXD4xw0f3SZtpDzKALTuUQx65Q2P4K353smpEMhqDIIz8hBNsbDPzjauWCOxTuPNIKsQhTeyZ59_o3i1_CTwvJcyHOb7jB103aGkd-5yxiWpCDqUID',
  },
];

export function CommunityExperiences() {
  const href = useLocaleHref();
  const trackRef = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener('resize', updateArrows);
    return () => window.removeEventListener('resize', updateArrows);
  }, [updateArrows]);

  const scrollByCard = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector('li');
    const step = card ? card.getBoundingClientRect().width + 24 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const arrowClass =
    'press flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white transition-colors hover:border-white/50 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-container disabled:pointer-events-none disabled:opacity-30';

  return (
    <section aria-labelledby="community-title" className="relative overflow-hidden bg-ink py-20 text-white md:py-28">
      {/* Ambient sunset-orange, ocean-blue & green glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-16 h-96 w-96 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(234,106,21,0.14), transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-12 h-96 w-96 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(2,132,199,0.14), transparent 70%)' }}
      />

      <div className="relative mx-auto max-w-7xl px-container-padding-mobile md:px-10 lg:px-container-padding-desktop">
        <Reveal className="mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow mb-4 text-sunset-glow">Community-led</p>
            <h2
              id="community-title"
              className="font-display text-[34px] font-medium leading-[1.05] tracking-tight md:text-[52px]"
            >
              An afternoon in someone&rsquo;s home,{' '}
              <span className="text-gold">not a tour bus.</span>
            </h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/70 md:text-[16px]">
              Small-group experiences run by the people who live there. Hosts set their own prices and keep at least
              80% of every booking.
            </p>
          </div>
          <div className="flex gap-3 lg:hidden" aria-label="Carousel controls" role="group">
            <button type="button" onClick={() => scrollByCard(-1)} disabled={!canPrev} aria-label="Previous experience" className={arrowClass}>
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <button type="button" onClick={() => scrollByCard(1)} disabled={!canNext} aria-label="Next experience" className={arrowClass}>
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </Reveal>

        <ul
          ref={trackRef}
          onScroll={updateArrows}
          className="hide-scrollbar -mx-container-padding-mobile flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-container-padding-mobile px-container-padding-mobile md:-mx-10 md:scroll-px-10 md:px-10 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-8 lg:overflow-visible lg:px-0"
        >
          {EXPERIENCES.map((exp, i) => (
            <Reveal
              as="li"
              key={exp.id}
              delay={i * 100}
              className="w-[84%] shrink-0 snap-start sm:w-[46%] lg:w-auto"
            >
              <Link
                href={href(`/attractions?q=${encodeURIComponent(exp.query)}`)}
                className="group flex h-full flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-3.5 backdrop-blur-sm transition-all duration-500 hover:-translate-y-1 hover:border-gold/40 hover:bg-white/[0.07] focus-visible:outline-none"
              >
                <div className="img-zoom relative aspect-[4/3] overflow-hidden rounded-2xl bg-ink-soft ring-gold ring-offset-2 ring-offset-ink group-focus-visible:ring-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={exp.image} alt={exp.title} loading="lazy" className="h-full w-full object-cover" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/70 to-transparent" />
                  <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full border border-ocean-sky/30 bg-ink/75 px-3 py-1 text-[12px] font-medium text-white backdrop-blur-md">
                    <span className="material-symbols-outlined text-[15px] text-ocean-sky" aria-hidden="true">
                      location_on
                    </span>
                    {exp.place}
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-3 px-1">
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-[14px] font-semibold ${
                      i === 0 ? 'bg-brown-warm text-white' : i === 1 ? 'bg-ocean text-white' : 'bg-sunset text-white'
                    }`}
                  >
                    {exp.host.replace('Hosted by ', '').split(' ').map((w) => w[0]).join('')}
                  </span>
                  <span className="text-[13px] leading-tight">
                    <span className="block font-medium text-white">{exp.host}</span>
                    <span className="block text-white/60">{exp.hostNote}</span>
                  </span>
                </div>

                <h3 className="mt-4 px-1 font-display text-[22px] font-medium leading-snug tracking-tight md:text-[24px]">
                  <span className="link-underline">{exp.title}</span>
                </h3>
                <p className="mb-5 mt-2 px-1 text-[14px] leading-relaxed text-white/70">{exp.description}</p>

                <div className="mt-auto flex items-center justify-between border-t border-white/10 px-1 pt-4 text-[13px]">
                  <span className="flex gap-4 text-white/65">
                    <span>{exp.duration}</span>
                    <span>{exp.group}</span>
                  </span>
                  <span className="text-[15px]">
                    <span className="tabular font-semibold text-gold">₵{exp.price}</span>
                    <span className="text-white/60"> / person</span>
                  </span>
                </div>
                <span className="sr-only">View experience</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
