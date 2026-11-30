'use client';

import { useEffect, useRef } from 'react';

function GyeNyame({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      {/* Top spiral curl */}
      <path
        d="M52 10c-12 0-20 7-20 15 0 6.5 5 11 11 11 4.5 0 7.5-3 7.5-6.5 0-3-2.4-5.2-5.5-5.2-2.2 0-3.8 1.5-3.8 3.5"
        stroke="currentColor"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      {/* Bottom spiral curl */}
      <path
        d="M48 90c12 0 20-7 20-15 0-6.5-5-11-11-11-4.5 0-7.5 3-7.5 6.5 0 3 2.4 5.2 5.5 5.2 2.2 0 3.8-1.5 3.8-3.5"
        stroke="currentColor"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      {/* Central vertical stem & side prongs */}
      <path d="M50 12v76" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M37 42c-9-4-19 0-21 8-2 8 5 15 15 12l6-2" stroke="currentColor" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M63 58c9 4 19 0 21-8 2-8-5-15-15-12l-6 2" stroke="currentColor" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="50" cy="50" r="7" fill="currentColor" />
    </svg>
  );
}

function Sankofa({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path
        d="M50 86C30 71 12 56 12 35c0-12 9-21 20-21 8 0 14.5 5 18 12 3.5-7 10-12 18-12 11 0 20 9 20 21 0 21-18 36-38 51Z"
        stroke="currentColor"
        strokeWidth="5.2"
        strokeLinejoin="round"
      />
      <path
        d="M25 36c0-5.5 4.2-9.8 9.5-9.8 5 0 8.8 4 8.8 9 0 6.8-6.5 11-12.2 11-2.6 0-4.6-1.5-4.6-4"
        stroke="currentColor"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M75 36c0-5.5-4.2-9.8-9.5-9.8-5 0-8.8 4-8.8 9 0 6.8 6.5 11 12.2 11 2.6 0 4.6-1.5 4.6-4"
        stroke="currentColor"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Adinkrahene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="38" stroke="currentColor" strokeWidth="5" />
      <circle cx="50" cy="50" r="24" stroke="currentColor" strokeWidth="5" />
      <circle cx="50" cy="50" r="10" fill="currentColor" />
    </svg>
  );
}

function Dwennimmen({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path d="M50 18v64M18 50h64" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M50 38c-14 0-24-8-24-18 0-6 5-10 11-10 5 0 9 3.5 9 8.5 0 3.5-2.5 6-5.5 6" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M50 38c14 0 24-8 24-18 0-6-5-10-11-10-5 0-9 3.5-9 8.5 0 3.5 2.5 6 5.5 6" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M50 62c-14 0-24 8-24 18 0 6 5 10 11 10 5 0 9-3.5 9-8.5 0-3.5-2.5-6-5.5-6" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M50 62c14 0 24 8 24 18 0 6-5 10-11 10-5 0-9-3.5-9-8.5 0-3.5 2.5-6 5.5-6" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
    </svg>
  );
}

function Akoma({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path
        d="M50 86C28 70 14 54 14 34c0-11 8.5-19 19-19 7.5 0 14 4.5 17 11 3-6.5 9.5-11 17-11 10.5 0 19 8 19 19 0 20-14 36-36 52Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="5.2"
        strokeLinejoin="round"
      />
      <path d="M50 38v28M37 51h26" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

function Aya({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path d="M50 12v76" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      {/* Fern frond pairs */}
      <path d="M50 24l-12-8M50 24l12-8" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M50 38l-18-10M50 38l18-10" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M50 54l-24-12M50 54l24-12" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M50 70l-28-13M50 70l28-13" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <path d="M36 88h28" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function Nyansapo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path
        d="M50 14c10 0 16 6 16 14 0 11-32 15-32 26 0 8 6 14 16 14s16-6 16-14c0-11-32-15-32-26 0-8 6-14 16-14Z"
        stroke="currentColor"
        strokeWidth="4.8"
        strokeLinejoin="round"
      />
      <path
        d="M14 50c0-10 6-16 14-16 11 0 15 32 26 32 8 0 14-6 14-16s-6-16-14-16c-11 0-15 32-26 32-8 0-14-6-14-16Z"
        stroke="currentColor"
        strokeWidth="4.8"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="50" r="6" fill="currentColor" />
    </svg>
  );
}

function Eban({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <rect x="16" y="16" width="68" height="68" rx="4" stroke="currentColor" strokeWidth="5" />
      <path d="M34 16v68M50 16v68M66 16v68M16 34h68M16 50h68M16 66h68" stroke="currentColor" strokeWidth="3.8" />
    </svg>
  );
}

function Duafe({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      {/* Arched wooden comb handle */}
      <path
        d="M24 44V26c0-9 11.6-15 26-15s26 6 26 15v18H24Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="27" r="4.5" fill="currentColor" />
      {/* Comb teeth */}
      <path d="M27 44v42M36.2 44v42M45.4 44v42M54.6 44v42M63.8 44v42M73 44v42" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" />
    </svg>
  );
}

function Akoben({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path
        d="M20 74c24-2 46-20 52-52l14 4c-8 42-34 62-64 62l-2-14Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="4.8"
        strokeLinejoin="round"
      />
      <ellipse cx="79" cy="24" rx="9" ry="5" transform="rotate(15 79 24)" stroke="currentColor" strokeWidth="4.5" />
      <path d="M44 64l8 11M58 50l10 10" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
    </svg>
  );
}

function Akofena({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      {/* Crossed ceremonial swords */}
      <path d="M22 78L72 18c4 4 6 10 2 16L32 82" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M78 78L28 18c-4 4-6 10-2 16l42 48" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23" cy="81" r="6" fill="currentColor" />
      <circle cx="77" cy="81" r="6" fill="currentColor" />
    </svg>
  );
}

function AnanseNtontan({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path d="M50 10v80M10 50h80M21.7 21.7l56.6 56.6M78.3 21.7L21.7 78.3" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" />
      <polygon points="50,18 73,27 82,50 73,73 50,82 27,73 18,50 27,27" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <polygon points="50,32 63,37 68,50 63,63 50,68 37,63 32,50 37,37" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="50" cy="50" r="5" fill="currentColor" />
    </svg>
  );
}

function FuntunfunefuDenkyemfunefu({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      {/* Shared central stomach */}
      <circle cx="50" cy="50" r="14" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="4.8" />
      {/* Top & bottom heads/tails */}
      <path d="M50 36V14l-9 7M50 14l9 7" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M50 64v22l-9-7M50 86l9-7" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* Left & right heads/tails */}
      <path d="M36 50H14l7-9M14 50l7 9" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M64 50h22l-7-9M86 50l-7 9" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BiNkaBi({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="36" stroke="currentColor" strokeWidth="4.8" />
      <path d="M24 38c8-12 28-12 36 0M76 62c-8 12-28 12-36 0" stroke="currentColor" strokeWidth="4.8" strokeLinecap="round" />
      <circle cx="33" cy="36" r="4" fill="currentColor" />
      <circle cx="67" cy="64" r="4" fill="currentColor" />
    </svg>
  );
}

function BeseSaka({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <ellipse cx="50" cy="24" rx="11" ry="15" stroke="currentColor" strokeWidth="4.6" />
      <ellipse cx="50" cy="76" rx="11" ry="15" stroke="currentColor" strokeWidth="4.6" />
      <ellipse cx="24" cy="50" rx="15" ry="11" stroke="currentColor" strokeWidth="4.6" />
      <ellipse cx="76" cy="50" rx="15" ry="11" stroke="currentColor" strokeWidth="4.6" />
      <circle cx="50" cy="50" r="8" fill="currentColor" />
    </svg>
  );
}

const SYMBOLS = [
  { name: 'Gye Nyame', Component: GyeNyame, size: 54, color: 'text-gold/25', xPct: 0.08, yPct: 0.16, vx: 26, vy: 18, vr: 7 },
  { name: 'Sankofa', Component: Sankofa, size: 48, color: 'text-primary-fixed/20', xPct: 0.22, yPct: 0.72, vx: -22, vy: 24, vr: -6 },
  { name: 'Adinkrahene', Component: Adinkrahene, size: 44, color: 'text-gold/20', xPct: 0.36, yPct: 0.28, vx: 28, vy: -20, vr: 8 },
  { name: 'Dwennimmen', Component: Dwennimmen, size: 52, color: 'text-sunset-glow/20', xPct: 0.48, yPct: 0.80, vx: -25, vy: -19, vr: -9 },
  { name: 'Akoma', Component: Akoma, size: 46, color: 'text-red-400/20', xPct: 0.62, yPct: 0.18, vx: 21, vy: 25, vr: 5 },
  { name: 'Aya', Component: Aya, size: 50, color: 'text-primary-fixed/20', xPct: 0.76, yPct: 0.65, vx: -19, vy: -23, vr: -7 },
  { name: 'Nyansapo', Component: Nyansapo, size: 48, color: 'text-ocean-sky/20', xPct: 0.88, yPct: 0.24, vx: -27, vy: 21, vr: 6 },
  { name: 'Eban', Component: Eban, size: 44, color: 'text-gold/20', xPct: 0.14, yPct: 0.46, vx: 24, vy: -26, vr: -8 },
  { name: 'Duafe', Component: Duafe, size: 48, color: 'text-sunset-glow/20', xPct: 0.54, yPct: 0.42, vx: -23, vy: 22, vr: 7 },
  { name: 'Akoben', Component: Akoben, size: 48, color: 'text-primary-fixed/20', xPct: 0.82, yPct: 0.82, vx: -20, vy: -24, vr: -6 },
  { name: 'Akofena', Component: Akofena, size: 50, color: 'text-gold/25', xPct: 0.30, yPct: 0.58, vx: 25, vy: 19, vr: 9 },
  { name: 'Ananse Ntontan', Component: AnanseNtontan, size: 52, color: 'text-ocean-sky/20', xPct: 0.68, yPct: 0.50, vx: -28, vy: -17, vr: -5 },
  { name: 'Funtunfunefu Denkyemfunefu', Component: FuntunfunefuDenkyemfunefu, size: 54, color: 'text-primary-fixed/20', xPct: 0.42, yPct: 0.12, vx: 19, vy: 27, vr: 6 },
  { name: 'Bi Nka Bi', Component: BiNkaBi, size: 46, color: 'text-sunset-glow/20', xPct: 0.92, yPct: 0.48, vx: -24, vy: -21, vr: -7 },
  { name: 'Bese Saka', Component: BeseSaka, size: 48, color: 'text-gold/20', xPct: 0.06, yPct: 0.84, vx: 22, vy: -22, vr: 8 },
];

export function FloatingAdinkra() {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = container.clientWidth || 1000;
    let height = container.clientHeight || 500;

    const bodies = SYMBOLS.map((sym) => ({
      x: sym.xPct * Math.max(width - sym.size, 40),
      y: sym.yPct * Math.max(height - sym.size, 40),
      vx: sym.vx,
      vy: sym.vy,
      angle: 0,
      vr: sym.vr,
      size: sym.size,
    }));

    const applyTransforms = () => {
      bodies.forEach((b, idx) => {
        const el = itemRefs.current[idx];
        if (el) {
          el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.angle}deg)`;
        }
      });
    };

    applyTransforms();
    if (prefersReduced) return;

    const onResize = () => {
      if (!container) return;
      width = container.clientWidth || width;
      height = container.clientHeight || height;
      bodies.forEach((b) => {
        b.x = Math.min(Math.max(b.x, 0), Math.max(width - b.size, 0));
        b.y = Math.min(Math.max(b.y, 0), Math.max(height - b.size, 0));
      });
    };
    window.addEventListener('resize', onResize);

    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      for (const b of bodies) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.vr * dt;

        const maxX = Math.max(width - b.size, 0);
        const maxY = Math.max(height - b.size, 0);

        if (b.x <= 0) {
          b.x = 0;
          b.vx = Math.abs(b.vx);
          b.vr = -b.vr;
        } else if (b.x >= maxX) {
          b.x = maxX;
          b.vx = -Math.abs(b.vx);
          b.vr = -b.vr;
        }

        if (b.y <= 0) {
          b.y = 0;
          b.vy = Math.abs(b.vy);
        } else if (b.y >= maxY) {
          b.y = maxY;
          b.vy = -Math.abs(b.vy);
        }
      }

      applyTransforms();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={containerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {SYMBOLS.map((item, idx) => {
        const IconComponent = item.Component;
        return (
          <div
            key={item.name}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            className={`absolute left-0 top-0 will-change-transform ${item.color}`}
            style={{ width: item.size, height: item.size }}
          >
            <IconComponent className="h-full w-full" />
          </div>
        );
      })}
    </div>
  );
}
