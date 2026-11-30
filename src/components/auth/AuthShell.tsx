'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useLocaleHref } from '@/components/home/useLocaleHref';

const DESKTOP_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuD_LLy-fCAhdSQjqIsvxB5PjPWHfc6Hrt5U7JBOogukiUpL1QReN8VTbXCprPiOtIGr2ZiQ57eeZU0H-2vRe6JC-4qnk06ng4TGvVAD9Uo2Vgn-Xnf29v0i0GUHwUugaxnBfJWh_TuPOgFweUIkfJMTpvyz_hKNFpx610QUZGNz-1LldG1PVpMRJdsVtLlb3kI-aMOfds5kmUeaufB7GsoCFv991jzerfBrsxE2pIrfNIXfieOSt0KKXSmzx0NfLsd18qkOqjvyCYhF';
const MOBILE_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCYoNgAVRg_6_ubJoMb9pypdo-Hd054fyvuoHO2MfItP_ThcaSHzbrzJeCg8jHaO9ZDJpS117ie4FgOa6BtbdiD4eDMAVOCAa7ubpMlpJ1YvGLXJOkgHhKCjysypfUpPrb_j3RJCjhUr-I5orsEfBpFixi_N2BDGCtuRGfBv-rNRkwwsbmo7YCxk5mW-AVV44IdtG7J2KjJiJ3TSf06gkX6llZNwbPwtfMllphT6ORXJ7V9MLTABmIjFjmEVPfnIMekHJpUNbBZUS61';

function BrandMark({ className = '', homeHref = '/' }: { className?: string; homeHref?: string }) {
  return (
    <Link href={homeHref} className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="GhanaXplore home">
      <span className="relative flex h-10 items-center justify-center transition-transform duration-500 ease-spring group-hover:scale-105">
        <Image
          src="/images/GhanaLogo.png"
          alt=""
          width={160}
          height={160}
          priority
          className="h-10 w-auto object-contain drop-shadow-sm"
        />
      </span>
      <span className="font-display text-[22px] font-semibold tracking-tight text-white drop-shadow-sm">
        Ghana<span className="text-gold">Xplore</span>
      </span>
    </Link>
  );
}

/**
 * Split-screen auth layout: a full-bleed photograph with a quiet caption on the
 * left (desktop), a compact photo header on mobile, and the form on the right.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  const href = useLocaleHref();

  return (
    <main className="min-h-screen bg-surface font-body text-on-surface md:flex">
      {/* Desktop photograph */}
      <section
        aria-label="GhanaXplore"
        className="relative hidden overflow-hidden bg-ink md:sticky md:top-0 md:flex md:h-screen md:w-1/2 lg:w-[56%]"
      >
        <img
          src={DESKTOP_IMAGE}
          alt="Golden light over the Ghanaian coast"
          className="absolute inset-0 h-full w-full animate-fade-in object-cover"
          style={{ animationDuration: '1.2s' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ocean-deep/35" aria-hidden="true" />
        <div
          className="pointer-events-none absolute bottom-0 left-0 h-80 w-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(234,106,21,0.22), transparent 70%)' }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex h-full w-full flex-col justify-between p-10 lg:p-14">
          <div className="flex items-center justify-between animate-fade-in" style={{ animationDelay: '200ms' }}>
            <BrandMark homeHref={href('/')} />
            <Link
              href={href('/attractions')}
              className="link-underline rounded-full border border-white/20 bg-ink/40 px-4 py-1.5 text-[13px] font-medium text-white/90 backdrop-blur-sm transition-colors hover:border-gold hover:text-white"
            >
              Browse without an account
            </Link>
          </div>

          <figure className="max-w-lg animate-fade-up" style={{ animationDelay: '350ms' }}>
            <span className="eyebrow text-sunset-glow"><span className="ghana-gradient-text">Akwaaba</span></span>
            <blockquote className="mt-5 font-display text-[34px] font-normal leading-[1.12] tracking-tight text-white lg:text-[42px]">
              &ldquo;Come for the castles and the canopy. Stay for the people who walk you through them.&rdquo;
            </blockquote>
            <figcaption className="mt-6 flex items-center gap-3 text-[13px] text-white/75">
              <span className="h-px w-8 bg-gold/70" aria-hidden="true" />
              Efua Ansah, guide at Cape Coast since 2011
            </figcaption>
          </figure>

          <div className="flex items-end justify-between gap-6 border-t border-white/15 pt-6 text-[12px] text-white/70">
            <p className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-gold" aria-hidden="true">
                verified
              </span>
              Verified partner of the Ghana Tourism Authority
            </p>
            <p className="tabular hidden text-ocean-sky lg:block">5.1053&deg; N, 1.2466&deg; W</p>
          </div>
        </div>
      </section>

      {/* Mobile photo header */}
      <header className="relative h-[212px] overflow-hidden bg-ink md:hidden">
        <img src={MOBILE_IMAGE} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/20 to-ink/70" aria-hidden="true" />
        <div className="relative z-10 flex h-full flex-col justify-between px-5 pb-10 pt-5">
          <BrandMark homeHref={href('/')} />
          <p className="max-w-[260px] font-display text-[20px] leading-snug tracking-tight text-white animate-fade-up">
            Ghana, booked properly. Even when the signal drops.
          </p>
        </div>
      </header>

      {/* Form column */}
      <section className="relative z-10 -mt-6 flex flex-1 flex-col rounded-t-3xl bg-surface md:mt-0 md:min-h-screen md:rounded-none">
        <div className="flex flex-1 flex-col items-center px-5 pb-10 pt-8 sm:px-8 md:justify-center md:px-12 md:py-14">
          {children}
        </div>
      </section>
    </main>
  );
}
