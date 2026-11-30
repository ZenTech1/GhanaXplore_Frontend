'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';

const SESSION_KEY = 'ghx:onboarding-seen';

export function OnboardingSplash() {
  const [visible, setVisible] = useState(true);
  const [phase, setPhase] = useState<'expand' | 'dock' | 'done'>('expand');
  const [dockTarget, setDockTarget] = useState<{ x: number; y: number; scale: number }>({
    x: 0,
    y: 0,
    scale: 0.42,
  });
  const brandRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false);
      setPhase('done');
      return;
    }

    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === '1') {
        setVisible(false);
        setPhase('done');
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    const HOLD_DURATION_MS = 5000;

    const timer = window.setTimeout(() => {
      const headerBrand = document.querySelector<HTMLElement>('header [aria-label="GhanaXplore home"]');
      const splashBrand = brandRef.current;

      if (headerBrand && splashBrand) {
        const targetRect = headerBrand.getBoundingClientRect();
        const sourceRect = splashBrand.getBoundingClientRect();
        if (targetRect.width > 0 && sourceRect.width > 0) {
          const dx = targetRect.left + targetRect.width / 2 - (sourceRect.left + sourceRect.width / 2);
          const dy = targetRect.top + targetRect.height / 2 - (sourceRect.top + sourceRect.height / 2);
          const scale = targetRect.height / sourceRect.height;
          setDockTarget({ x: dx, y: dy, scale });
        }
      }

      setPhase('dock');

      window.setTimeout(() => {
        try {
          window.sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
          // Ignore
        }
        setPhase('done');
        setVisible(false);
      }, 850);
    }, HOLD_DURATION_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  if (!visible || phase === 'done') return null;

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-label="Welcome to GhanaXplore"
        aria-modal="true"
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'dock' ? 0 : 1 }}
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: phase === 'dock' ? 0.14 : 0 }}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#09130d] text-white"
      >
        {/* Top Kente accent stripe */}
        <div className="kente-rule absolute inset-x-0 top-0 h-[4px]" aria-hidden="true" />

        {/* Atmospheric Ghana glows */}
        <motion.div
          aria-hidden="true"
          animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute h-[420px] w-[420px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(245,183,0,0.28) 0%, rgba(11,102,35,0.24) 48%, rgba(234,106,21,0.12) 72%, transparent 100%)',
          }}
        />

        {/* Animated Brand Logo + Title that docks into header */}
        <motion.div
          ref={brandRef}
          initial={{ scale: 0.65, opacity: 0, y: 18 }}
          animate={
            phase === 'dock'
              ? {
                  x: dockTarget.x,
                  y: dockTarget.y,
                  scale: dockTarget.scale,
                  opacity: 0.92,
                }
              : {
                  scale: [0.65, 1.16, 1.04],
                  opacity: 1,
                  y: 0,
                }
          }
          transition={
            phase === 'dock'
              ? { duration: 0.82, ease: [0.16, 1, 0.3, 1] }
              : { duration: 1.5, ease: [0.16, 1, 0.3, 1] }
          }
          className="relative z-10 flex flex-col items-center gap-4 sm:flex-row sm:gap-5"
        >
          <span className="relative flex items-center justify-center">
            <Image
              src="/images/GhanaLogo.png"
              alt="GhanaXplore"
              width={240}
              height={240}
              priority
              className="h-24 w-auto object-contain drop-shadow-[0_12px_32px_rgba(245,183,0,0.3)] sm:h-28"
            />
          </span>
          <span className="font-display text-[40px] font-semibold tracking-tight text-white drop-shadow-sm sm:text-[52px]">
            Ghana<span className="text-gold">Xplore</span>
          </span>
        </motion.div>

        {/* Subtitle & 5-second progress bar */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: phase === 'dock' ? 0 : 1, y: phase === 'dock' ? -8 : 0 }}
          transition={{ duration: 0.5, delay: phase === 'dock' ? 0 : 0.35 }}
          className="relative z-10 mt-6 flex flex-col items-center text-center"
        >
          <p className="text-[12px] font-semibold uppercase tracking-[0.26em] text-gold/90 sm:text-[13px]">
            Akwaaba &middot; Welcome to Ghana
          </p>
          <p className="mt-2 max-w-xs text-[14px] text-white/65 sm:max-w-sm">
            Discover heritage, rainforests, and vibrant culture across all 16 regions.
          </p>

          <div className="mt-6 h-[3px] w-44 overflow-hidden rounded-full bg-white/15">
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 4.8, ease: 'linear' }}
              className="h-full rounded-full bg-gradient-to-r from-[#0b6623] via-[#f5b700] to-[#ea6a15]"
            />
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
