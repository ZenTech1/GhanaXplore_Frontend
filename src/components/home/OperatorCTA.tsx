'use client';

import { CreepyButton } from '@/components/ui/CreepyButton';
import { Reveal } from '@/components/ui/Reveal';
import { useLocaleHref } from './useLocaleHref';

const PERKS = [
  {
    icon: 'sell',
    title: 'Free to list',
    body: 'A 10% fee only when a booking is completed. No upfront costs, no monthly subscription.',
    color: 'text-gold',
  },
  {
    icon: 'account_balance_wallet',
    title: 'MoMo payouts in 48 hrs',
    body: 'Straight to your MTN or Telecel wallet. No bank account required to get started.',
    color: 'text-sunset-glow',
  },
  {
    icon: 'verified',
    title: 'GTA licence support',
    body: 'We help you through the inspection paperwork. Our team has helped 480+ operators get certified.',
    color: 'text-ocean-sky',
  },
];

export function OperatorCTA() {
  const href = useLocaleHref();

  return (
    <section aria-labelledby="operators-title" className="px-2 pb-4 sm:px-3 md:px-4">
      <Reveal variant="scale" className="relative overflow-hidden rounded-[1.5rem] bg-ink text-white shadow-lift md:rounded-[2.25rem]">
        {/* Kente stripe top */}
        <div className="kente-rule" aria-hidden="true" />

        {/* Background atmospheric orbs: sunset, green, ocean blue */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div
            className="absolute -right-28 -top-28 h-[420px] w-[420px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(234,106,21,0.18) 0%, transparent 70%)' }}
          />
          <div
            className="absolute -bottom-28 -left-24 h-96 w-96 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(11,102,35,0.22) 0%, transparent 70%)' }}
          />
          <div
            className="absolute bottom-10 right-1/3 h-80 w-80 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(3,105,161,0.16) 0%, transparent 70%)' }}
          />

          {/* Grid pattern overlay */}
          <svg
            className="absolute inset-0 h-full w-full opacity-[0.03]"
            aria-hidden="true"
          >
            <defs>
              <pattern id="operator-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#operator-grid)" />
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-14 md:px-10 md:py-20 lg:grid-cols-12 lg:gap-16 lg:px-16">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-4 text-gold">For operators &amp; hosts</p>
            <h2
              id="operators-title"
              className="font-display text-[32px] font-medium leading-[1.08] tracking-tight md:text-[52px]"
            >
              Run a guesthouse in Busua or a canoe trip at Ada Foah?{' '}
              <span className="sunset-text">Put it in front of the travellers looking for it.</span>
            </h2>

            {/* Quick proof */}
            <div className="mt-6 flex flex-wrap gap-3 text-[14px]">
              {[
                { icon: 'people', stat: '480+', label: 'operators', iconCls: 'text-primary-fixed' },
                { icon: 'star', stat: '4.9★', label: 'avg. rating', iconCls: 'text-gold' },
                { icon: 'payments', stat: '48hr', label: 'payout', iconCls: 'text-sunset-glow' },
              ].map((p) => (
                <div
                  key={p.stat}
                  className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 backdrop-blur-sm"
                >
                  <span className={`material-symbols-outlined text-[16px] ${p.iconCls}`} aria-hidden="true">
                    {p.icon}
                  </span>
                  <span className="tabular font-semibold text-white">{p.stat}</span>
                  <span className="text-white/65">{p.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <CreepyButton
                href={href('/register')}
                heightClassName="h-[52px]"
                className="rounded-full"
                coverClassName="border-transparent bg-gold px-7 text-[15px] font-semibold text-ink shadow-soft group-hover:bg-secondary-fixed group-hover:shadow-lift"
              >
                <span>List your attraction</span>
                <span
                  className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </CreepyButton>
              <CreepyButton
                href={href('/dashboard')}
                heightClassName="h-[52px]"
                className="rounded-full"
                coverClassName="border-ocean-sky/35 bg-ocean-deep/90 px-7 text-[15px] font-medium text-white backdrop-blur-sm group-hover:border-ocean-sky group-hover:bg-ocean"
              >
                <span className="material-symbols-outlined text-[18px] text-ocean-sky" aria-hidden="true">dashboard</span>
                <span>See the operator dashboard</span>
              </CreepyButton>
            </div>
            <p className="mt-5 text-[13px] text-white/50">
              <span className="tabular font-medium text-white/80">480+</span> operators already listed, from Kumasi to Paga.
            </p>
          </div>

          {/* Perks list */}
          <ul className="flex flex-col justify-center gap-0 divide-y divide-white/10 border-y border-white/10 lg:col-span-5">
            {PERKS.map((p, i) => (
              <li
                key={p.title}
                className="group flex items-start gap-5 rounded-xl px-2 py-6 transition-all duration-300 hover:bg-white/[0.04]"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 transition-all duration-300 group-hover:border-gold/50 group-hover:bg-white/10"
                >
                  <span className={`material-symbols-outlined text-[22px] ${p.color}`} aria-hidden="true">
                    {p.icon}
                  </span>
                </span>
                <span>
                  <span className="block text-[15px] font-semibold text-white">{p.title}</span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-white/65">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  );
}
