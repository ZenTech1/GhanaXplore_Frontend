'use client';

import { CreepyButton } from '@/components/ui/CreepyButton';
import { Reveal } from '@/components/ui/Reveal';
import { useLocaleHref } from './useLocaleHref';

const IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAUsrAiz8I_Cy5J32WnWp9fo-WP3ud3e1aCAQD07NTqkAoF822fzfZ_0kuJkuyBKVGv4k76Ek8T8U7UHuqqm6lDBj7ZvC1udI_3O_WJRDlxnOQ89mJvQLFr33gV6cZckohpEtk85n3axyMg51avxuxFeGT690slRm9DPjEWA31pBz-o2vwyqfjKXPXI867oif8BY5CBpdDRNpIrGdqRRxqF5rx1EzNvtaHUXB91FZERY4vki-ApXvumPLkrtAvIealdNzVQqVzANTtw';

const POINTS = [
  {
    icon: 'offline_bolt',
    title: 'Guides that work with one bar of signal — or none',
    body: 'Save a region before you leave Accra. Maps, opening hours, entry fees and the history behind each site stay on your phone for the long road from Tamale to Larabanga.',
    detail: 'Offline packs from 6 MB',
    color: 'text-ocean',
    badgeCls: 'border-ocean/20 bg-ocean-tint/60 text-ocean',
    dotCls: 'bg-ocean',
  },
  {
    icon: 'payments',
    title: 'Pay the way Ghana pays',
    body: 'Book a canoe to Nzulezo or a room in Busua with MTN MoMo, Telecel Cash or a card. No foreign-transaction surprises, receipts in cedis.',
    detail: 'MoMo · Telecel Cash · Visa',
    color: 'text-sunset',
    badgeCls: 'border-sunset/20 bg-sunset-tint/70 text-sunset',
    dotCls: 'bg-sunset',
  },
  {
    icon: 'verified',
    title: 'Every listing checked by the Ghana Tourism Authority',
    body: 'Operators are licensed and inspected before they appear here. If something is not as described, our Accra team answers on WhatsApp — usually within the hour.',
    detail: 'GTA licence on every page',
    color: 'text-primary',
    badgeCls: 'border-primary/20 bg-primary/8 text-primary',
    dotCls: 'bg-primary',
  },
  {
    icon: 'eco',
    title: 'Money that stays in the village',
    body: 'Community-run sites like Tafi Atome and Wechiau keep the majority of every booking. We publish the split on each listing so you can see it.',
    detail: 'Up to 85% to host communities',
    color: 'text-brown',
    badgeCls: 'border-brown/20 bg-brown-tint/70 text-brown',
    dotCls: 'bg-gold',
  },
];

export function WhyGhanaXplore() {
  const href = useLocaleHref();

  return (
    <section aria-labelledby="why-title" className="py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 md:px-10 lg:grid-cols-12 lg:gap-20 lg:px-16">
        {/* Sticky image panel */}
        <div className="lg:col-span-5">
          <Reveal variant="fade" className="lg:sticky lg:top-28">
            <figure>
              <div className="relative overflow-hidden rounded-3xl border border-brown/20 bg-surface-container shadow-card">
                <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-[3/4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={IMAGE}
                    alt="Travellers exploring Ghana with GhanaXplore"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  {/* Gradient bottom overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-transparent to-transparent" aria-hidden="true" />
                </div>

                {/* Floating UI card — Ocean Blue offline pack indicator */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-2xl border border-white/60 bg-surface-container-lowest/95 p-3.5 shadow-lift backdrop-blur-md sm:right-auto sm:w-72 md:bottom-6 md:left-6">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ocean-tint text-ocean">
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true" style={{ fontVariationSettings: "'FILL' 1" }}>
                      download_done
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-ink">Savannah Region pack</span>
                    <span className="block text-[12px] text-on-surface-variant">
                      <span className="tabular font-medium text-ocean">18.4 MB</span> &middot; Saved for offline
                    </span>
                  </span>
                  <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ocean-bright opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-ocean" />
                  </span>
                </div>
              </div>

              <figcaption className="mt-3 text-[13px] text-on-surface-variant">
                Region packs keep maps, fees and site history on your phone &mdash; even on the last 40 km to Mole,
                where the signal gives out.
              </figcaption>
            </figure>

            {/* Quick highlights below image */}
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                { icon: 'wifi_off', label: 'Works offline', iconCls: 'text-ocean' },
                { icon: 'phone_android', label: 'iOS & Android', iconCls: 'text-primary' },
                { icon: 'translate', label: 'English & Français', iconCls: 'text-gold-deep' },
                { icon: 'support_agent', label: '24hr support', iconCls: 'text-sunset' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-xl border border-outline-variant/70 bg-surface-container-lowest px-3.5 py-3 shadow-soft"
                >
                  <span className={`material-symbols-outlined text-[18px] ${item.iconCls}`} aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="text-[13px] font-medium text-ink">{item.label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* Content */}
        <div className="lg:col-span-7">
          <Reveal>
            <p className="eyebrow mb-4 text-primary">Why GhanaXplore</p>
            <h2
              id="why-title"
              className="font-display text-[34px] font-medium leading-[1.05] tracking-tight text-ink md:text-[52px]"
            >
              Made in Accra, for the roads between the places you&rsquo;ve heard of.
            </h2>
          </Reveal>

          <ol className="mt-10 border-t border-ink md:mt-14">
            {POINTS.map((p, i) => (
              <Reveal
                as="li"
                key={p.title}
                delay={i * 80}
                className="group grid grid-cols-[auto_1fr] gap-x-5 rounded-xl border-b border-outline-variant/80 px-2 py-7 transition-colors duration-300 hover:bg-surface-container-lowest/80 md:gap-x-10 md:px-4 md:py-9"
              >
                {/* Number + icon */}
                <div className="flex flex-col items-center gap-2">
                  <span
                    className={`tabular font-display text-[22px] font-medium leading-none text-outline transition-colors duration-500 group-hover:text-ink md:text-[28px]`}
                    aria-hidden="true"
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={`material-symbols-outlined text-[20px] opacity-40 transition-all duration-500 group-hover:scale-110 group-hover:opacity-100 ${p.color}`}
                    aria-hidden="true"
                  >
                    {p.icon}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-[21px] font-medium leading-snug tracking-tight text-ink md:text-[26px]">
                    {p.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-on-surface-variant md:text-[16px]">
                    {p.body}
                  </p>
                  <p className={`mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] ${p.badgeCls}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${p.dotCls}`} aria-hidden="true" />
                    {p.detail}
                  </p>
                </div>
              </Reveal>
            ))}
          </ol>

          <Reveal delay={120} className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <CreepyButton
              href={href('/attractions')}
              heightClassName="h-[52px]"
              className="rounded-full"
              coverClassName="border-transparent bg-ink px-7 text-[15px] font-medium text-white shadow-soft group-hover:bg-primary group-hover:shadow-lift"
            >
              <span>Start planning your trip</span>
              <span
                className="material-symbols-outlined text-[18px] text-gold transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </CreepyButton>
            <CreepyButton
              href={href('/register')}
              heightClassName="h-[52px]"
              className="rounded-full"
              coverClassName="border-brown/30 bg-surface-container-lowest px-7 text-[15px] font-medium text-ink group-hover:border-primary group-hover:text-primary"
            >
              <span>Create a free account</span>
            </CreepyButton>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
