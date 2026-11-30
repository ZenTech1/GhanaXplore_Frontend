'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { LiquidText } from '@/components/ui/LiquidText';
import { useLocaleHref } from '@/components/home/useLocaleHref';
import { FloatingAdinkra } from './FloatingAdinkra';

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      { label: 'All attractions', href: '/attractions' },
      { label: 'Heritage sites', href: '/attractions?q=heritage' },
      { label: 'National parks', href: '/attractions?q=national+park' },
      { label: 'Festivals', href: '/attractions?q=festivals' },
      { label: 'Beaches', href: '/attractions?q=beaches' },
    ],
  },
  {
    title: 'Partners',
    links: [
      { label: 'List your attraction', href: '/register' },
      { label: 'Operator dashboard', href: '/dashboard' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about' },
      { label: 'Support centre', href: '/support' },
      { label: 'Terms of service', href: '/terms' },
      { label: 'Privacy policy', href: '/privacy' },
      { label: 'Accessibility', href: '/accessibility' },
    ],
  },
];

const PAYMENT_ICONS = [
  { name: 'MTN MoMo', abbr: 'MTN', color: '#FFCB00', bg: '#1C1C1C' },
  { name: 'Telecel Cash', abbr: 'TEL', color: '#E4001B', bg: '#FFFFFF' },
  { name: 'Visa', abbr: 'VISA', color: '#1A1F71', bg: '#fff' },
  { name: 'Mastercard', abbr: 'MC', color: '#F79E1B', bg: '#1C1C1C' },
];

export function Footer() {
  const href = useLocaleHref();
  const pathname = usePathname() ?? '/';
  const isFrench = pathname === '/fr' || pathname.startsWith('/fr/');
  const localizedPath = isFrench ? pathname.slice(3) || '/' : pathname;
  const englishHref = localizedPath;
  const frenchHref = `/fr${localizedPath === '/' ? '' : localizedPath}`;

  return (
    <footer className="relative mt-24 overflow-hidden bg-[#09130d] text-white/80">
      {/* Kente stripe top */}
      <div className="kente-rule opacity-90" aria-hidden="true" />

      {/* Floating Ghanaian Adinkra symbols */}
      <FloatingAdinkra />

      {/* Oversized interactive LiquidText wordmark backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 left-1/2 h-[340px] w-full max-w-7xl -translate-x-1/2 select-none opacity-45 md:-bottom-14 md:h-[460px]"
      >
        <LiquidText
          text="Akwaaba"
          fontSize={380}
          font="Fraunces, Georgia, serif"
          gradientColors={['#22c55e', '#f5b700', '#ef4444']}
          className="h-full w-full"
        />
      </div>

      {/* Atmospheric multi-hue glows: green, ocean blue, sunset gold */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[420px] w-[420px] -translate-x-1/3 -translate-y-1/3 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(11,102,35,0.18), transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-10 h-[380px] w-[380px] translate-x-1/3 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(192,5,5,0.16), transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 h-[320px] w-[520px] -translate-x-1/2 translate-y-1/2 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(245,183,0,0.12), transparent 70%)' }}
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-32 pt-16 md:px-10 md:pb-12 md:pt-20 lg:px-16">
        <section className="relative mb-14 overflow-hidden rounded-[28px] border border-white/10 bg-[linear-gradient(112deg,rgba(19,80,42,.88),rgba(23,48,33,.96)_52%,rgba(74,33,27,.88))] px-6 py-7 shadow-[0_24px_65px_-34px_rgba(0,0,0,.8)] sm:px-8 sm:py-8 md:mb-16 md:grid md:grid-cols-[1fr_auto] md:items-center md:gap-8 md:px-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
          <div className="relative">
            <p className="text-[10px] font-semibold uppercase tracking-[.24em] text-white/55">The warmth of Ghana, wherever you go</p>
            <h2 className="mt-2 font-display text-[30px] font-medium leading-tight tracking-tight text-white sm:text-[38px]">
              <span className="ghana-gradient-text">Akwaaba</span><span className="text-white"> to Ghana.</span>
            </h2>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-white/65 sm:text-[15px]">
              Find the places, people and stories that make every journey feel like a welcome.
            </p>
          </div>
          <CreepyButton
            href={href('/attractions')}
            heightClassName="h-[46px]"
            className="mt-5 rounded-full md:mt-0"
            coverClassName="border-transparent bg-gradient-to-r from-[#f5b700] via-[#f4cc68] to-[#e9a93d] px-6 text-[13.5px] font-semibold text-[#172117] shadow-[0_8px_28px_-10px_rgba(245,183,0,.7)]"
          >
            <span>Explore Ghana</span>
            <span className="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">arrow_forward</span>
          </CreepyButton>
        </section>

        <div className="grid gap-12 md:grid-cols-12">
          {/* Brand + exploration link */}
          <div className="md:col-span-5">
            <Link href={href('/')} className="inline-flex items-center gap-2.5 group">
              <span className="relative flex h-10 items-center justify-center transition-transform duration-300 group-hover:scale-105">
                <Image
                  src="/images/GhanaLogo.png"
                  alt=""
                  width={160}
                  height={160}
                  className="h-10 w-auto object-contain"
                />
              </span>
              <span className="font-display text-[22px] font-semibold tracking-tight text-white">
                Ghana<span className="text-gold">Xplore</span>
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-white/65">
              Castles, canopies, chop bars and kente looms &mdash; curated with the people who know them best, in
              partnership with the Ghana Tourism Authority.
            </p>

            {/* GTA badge */}
            <div className="mt-5 inline-flex items-center gap-2.5 rounded-xl border border-gold/25 bg-white/5 px-4 py-2.5">
              <span className="material-symbols-outlined text-[18px] text-gold" aria-hidden="true">
                verified
              </span>
              <span className="text-[12px] leading-snug">
                <span className="block font-medium text-white">Official Partner</span>
                <span className="text-white/55">Ghana Tourism Authority</span>
              </span>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-2 text-[11px] text-white/45" aria-label="Discover Ghana">
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">Coastlines</span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">Culture</span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">Wild places</span>
            </div>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-7">
            {COLUMNS.map((col, idx) => (
              <div key={col.title}>
                <h3 className={`text-[12px] font-semibold uppercase tracking-[0.16em] ${idx === 0 ? 'text-ocean-sky' : idx === 1 ? 'text-sunset-glow' : 'text-gold'}`}>
                  {col.title}
                </h3>
                <ul className="mt-5 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={href(link.href)}
                        className="link-underline text-[14px] text-white/70 transition-colors duration-300 hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Payment methods */}
        <div className="mt-12 flex flex-wrap items-center gap-3 pt-8">
          <span className="text-[12px] text-white/35">We accept:</span>
          {PAYMENT_ICONS.map((p) => (
            <span
              key={p.name}
              className="inline-flex h-8 items-center rounded-md border border-white/10 px-2.5 text-[11px] font-bold"
              style={{ color: p.color, background: p.bg }}
              title={p.name}
            >
              {p.abbr}
            </span>
          ))}
          <span className="ml-auto hidden items-center gap-1.5 text-[12px] text-white/35 md:flex">
            <span className="material-symbols-outlined text-[14px]">lock</span>
            All transactions are encrypted and secure
          </span>
        </div>

        {/* Bottom bar */}
        <div className="mt-6 flex flex-col gap-4 pt-6 text-[13px] text-white/35 md:flex-row md:items-center md:justify-between">
          <p>&copy; 2026 GhanaXplore Ltd. In partnership with the Ghana Tourism Authority.</p>
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5" aria-label="Change language">
              <span className="material-symbols-outlined text-[16px]">language</span>
              <Link
                href={englishHref}
                aria-current={!isFrench ? 'page' : undefined}
                className={`link-underline ${isFrench ? 'hover:text-white/70' : 'text-white/70'}`}
              >
                English
              </Link>
              <span aria-hidden="true">&middot;</span>
              <Link
                href={frenchHref}
                aria-current={isFrench ? 'page' : undefined}
                className={`link-underline ${isFrench ? 'text-white/70' : 'hover:text-white/70'}`}
              >
                Français
              </Link>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">payments</span>
              GHS ₵
            </span>
            <Link href={href('/sitemap')} className="link-underline hover:text-white/70">
              Sitemap
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
