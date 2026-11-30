'use client';

import Link from 'next/link';
import { HeaderNav } from '@/components/layout/HeaderNav';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { useLocaleHref } from '@/components/home/useLocaleHref';

export default function NotFound() {
  const href = useLocaleHref();

  return (
    <div className="min-h-screen bg-background pb-28 md:pb-0">
      <HeaderNav />
      <main className="grain relative mx-auto flex min-h-[calc(100vh-80px)] max-w-3xl flex-col items-center justify-center px-6 py-20 text-center">
        <span className="kente-rule mb-6 w-24 rounded-full" aria-hidden="true" />
        <p className="eyebrow animate-fade-up text-sunset">Error 404 · Off the map</p>
        <h1
          className="animate-fade-up mt-6 font-display text-[88px] font-medium leading-none tracking-tight text-ink md:text-[140px]"
          style={{ animationDelay: '80ms' }}
        >
          Ɔkwan<span className="sunset-text">?</span>
        </h1>
        <p
          className="animate-fade-up mt-6 max-w-md text-[17px] leading-relaxed text-on-surface-variant"
          style={{ animationDelay: '160ms' }}
        >
          Even the best guides take a wrong turn. The page you&apos;re looking for has wandered off — let&apos;s get you back
          on the trail.
        </p>
        <div className="animate-fade-up mt-10 flex flex-wrap justify-center gap-3" style={{ animationDelay: '240ms' }}>
          <Link
            href={href('/')}
            className="press inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-[15px] font-medium text-white shadow-soft transition-colors hover:bg-primary-container"
          >
            <span className="material-symbols-outlined text-[18px] text-gold">home</span>
            Back home
          </Link>
          <Link
            href={href('/attractions')}
            className="press inline-flex items-center gap-2 rounded-full border border-ocean/30 bg-surface-container-lowest px-6 py-3 text-[15px] font-medium text-ocean transition-colors hover:border-ocean hover:bg-ocean hover:text-white"
          >
            Browse attractions
          </Link>
        </div>
      </main>
      <MobileBottomNav />
    </div>
  );
}
