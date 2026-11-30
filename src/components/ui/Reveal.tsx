'use client';

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from 'react';

type RevealVariant = 'up' | 'fade' | 'scale' | 'left' | 'right';

interface RevealProps {
  children: ReactNode;
  /** Element to render. Defaults to div. */
  as?: ElementType;
  /** Delay in ms before the transition starts. */
  delay?: number;
  variant?: RevealVariant;
  className?: string;
  style?: CSSProperties;
  /** Fraction of the element that must be visible. */
  threshold?: number;
  id?: string;
}

/**
 * Fades/slides its children in the first time they scroll into view.
 * Pure CSS transition (see `.reveal` in globals.css) — no animation library.
 */
export function Reveal({
  children,
  as: Tag = 'div',
  delay = 0,
  variant = 'up',
  className = '',
  style,
  threshold = 0.15,
  id,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -40px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return (
    <Tag
      ref={ref}
      id={id}
      data-visible={visible}
      data-variant={variant}
      className={`reveal ${className}`}
      style={{ ...style, ['--reveal-delay' as string]: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}
