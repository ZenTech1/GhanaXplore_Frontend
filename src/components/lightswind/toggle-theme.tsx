'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

type ToggleThemeProps = React.ComponentPropsWithoutRef<'button'> & {
  duration?: number;
  animationType?: 'none' | 'circle-spread' | 'round-morph' | 'diag-down-right';
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => { ready: Promise<void> };
};

/** Theme toggle with the Lightswind round-morph view transition. */
export function ToggleTheme({
  className = '',
  duration = 400,
  animationType = 'circle-spread',
  ...props
}: ToggleThemeProps) {
  const [isDark, setIsDark] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateTheme = () => setIsDark(document.documentElement.classList.contains('dark'));
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const toggleTheme = useCallback(async () => {
    const applyTheme = () => {
      const nextIsDark = !document.documentElement.classList.contains('dark');
      document.documentElement.classList.toggle('dark', nextIsDark);
      window.localStorage.setItem('ghanaxplore-theme', nextIsDark ? 'dark' : 'light');
      setIsDark(nextIsDark);
    };

    const startViewTransition = (document as ViewTransitionDocument).startViewTransition;
    const button = buttonRef.current;
    if (!startViewTransition || !button || animationType === 'none') {
      applyTheme();
      return;
    }

    const transition = startViewTransition.call(document, () => flushSync(applyTheme));
    await transition.ready;

    const { top, left, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const maxRadius = Math.hypot(Math.max(left, window.innerWidth - left), Math.max(top, window.innerHeight - top));

    if (animationType === 'round-morph') {
      document.documentElement.animate(
        [{ opacity: 0, transform: 'scale(0.8) rotate(5deg)' }, { opacity: 1, transform: 'scale(1) rotate(0deg)' }],
        { duration: duration * 1.2, easing: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)', pseudoElement: '::view-transition-new(root)' },
      );
    } else if (animationType === 'diag-down-right') {
      document.documentElement.animate(
        { clipPath: ['polygon(0 0, 0 0, 0 0, 0 0)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)'] },
        { duration: duration * 1.5, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    } else {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`] },
        { duration, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      );
    }
  }, [animationType, duration]);

  return (
    <button
      ref={buttonRef}
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      onClick={toggleTheme}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant/70 bg-surface-container-lowest text-on-surface shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-card focus-visible:outline-none ${className}`}
      {...props}
    >
      <span className="sr-only">{isDark ? 'Switch to light mode' : 'Switch to dark mode'}</span>
      {isDark ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-current">
          <path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.6 8.6 0 1 0 20.2 15.4Z" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-current">
          <path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1Zm0 18a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0v-1a1 1 0 0 1 1-1ZM2 12a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2H3a1 1 0 0 1-1-1Zm17 0a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2h-1a1 1 0 0 1-1-1ZM4.9 4.9a1 1 0 0 1 1.4 0l.7.7a1 1 0 1 1-1.4 1.4l-.7-.7a1 1 0 0 1 0-1.4Zm12.1 12.1a1 1 0 0 1 1.4 0l.7.7a1 1 0 0 1-1.4 1.4l-.7-.7a1 1 0 0 1 0-1.4ZM19.1 4.9a1 1 0 0 1 0 1.4l-.7.7A1 1 0 1 1 17 5.6l.7-.7a1 1 0 0 1 1.4 0ZM7 17a1 1 0 0 1 0 1.4l-.7.7a1 1 0 0 1-1.4-1.4l.7-.7A1 1 0 0 1 7 17Z" />
        </svg>
      )}
    </button>
  );
}
