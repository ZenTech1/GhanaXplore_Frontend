'use client';

import Link from 'next/link';
import {
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type PointerEvent,
  type ReactNode,
} from 'react';

type BaseProps = {
  children: ReactNode;
  className?: string;
  coverClassName?: string;
  heightClassName?: string;
};

type ButtonProps = BaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
    href?: undefined;
    asSpan?: false;
  };

type LinkProps = BaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'href'> & {
    href: string;
    asSpan?: false;
  };

type SpanProps = BaseProps &
  Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
    href?: undefined;
    asSpan: true;
  };

export type CreepyButtonProps = ButtonProps | LinkProps | SpanProps;

export function CreepyButton({
  children,
  className = '',
  coverClassName = '',
  heightClassName = 'h-14',
  onPointerLeave,
  onPointerMove,
  ...props
}: CreepyButtonProps) {
  const eyesRef = useRef<HTMLSpanElement>(null);
  const [eyeCoords, setEyeCoords] = useState({ x: 0, y: 0 });

  const updateEyes = (event: PointerEvent<HTMLElement>) => {
    const eyes = eyesRef.current;
    if (eyes) {
      const rect = eyes.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const distance = Math.hypot(dx, dy) || 1;
      const movement = Math.min(distance / 70, 1);
      setEyeCoords({ x: (dx / distance) * movement, y: (dy / distance) * movement });
    }

    (onPointerMove as ((e: PointerEvent<HTMLElement>) => void) | undefined)?.(event);
  };

  const resetEyes = (event: PointerEvent<HTMLElement>) => {
    setEyeCoords({ x: 0, y: 0 });
    (onPointerLeave as ((e: PointerEvent<HTMLElement>) => void) | undefined)?.(event);
  };

  const pupilStyle = {
    transform: `translate(calc(-50% + ${eyeCoords.x * 38}%), calc(-50% + ${eyeCoords.y * 38}%))`,
  };

  const sharedClassName = `group relative inline-flex select-none items-center justify-center rounded-2xl bg-[#102318] outline-none focus-visible:ring-2 focus-visible:ring-[#c9a448] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-[#17251b] dark:focus-visible:ring-offset-[#111714] ${className}`;

  const innerContent = (
    <>
      <span ref={eyesRef} aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-4 z-0 flex h-3 items-center gap-1">
        {[0, 1].map((eye) => (
          <span key={eye} className="creepy-button-eye relative h-3 w-3 overflow-hidden rounded-full bg-white dark:bg-[#dcebd8]">
            <span
              className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full bg-[#102318] transition-transform duration-75 ease-out dark:bg-[#203a27]"
              style={pupilStyle}
            />
          </span>
        ))}
      </span>
      <span
        className={`absolute inset-0 z-10 flex origin-[1.25em_50%] items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-[inherit] border px-6 py-2.5 text-[14px] font-semibold tracking-wide transition-transform duration-300 ease-out-expo group-hover:-rotate-[9deg] group-focus-within:-rotate-[9deg] ${coverClassName}`}
      >
        <span aria-hidden="true" className="creepy-button-shine pointer-events-none absolute inset-0 z-20" />
        <span className="relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap">{children}</span>
      </span>
      <span
        aria-hidden="true"
        className={`flex items-center justify-center gap-2 whitespace-nowrap px-6 py-2.5 text-[14px] font-semibold tracking-wide opacity-0 ${heightClassName}`}
      >
        {children}
      </span>
    </>
  );

  if ('asSpan' in props && props.asSpan) {
    const { asSpan: _asSpan, ...spanProps } = props as SpanProps;
    return (
      <span
        {...spanProps}
        onPointerMove={updateEyes}
        onPointerLeave={resetEyes}
        className={sharedClassName}
      >
        {innerContent}
      </span>
    );
  }

  if (typeof props.href === 'string') {
    const { href, asSpan: _asSpan, ...anchorProps } = props as LinkProps;
    return (
      <Link
        href={href}
        {...anchorProps}
        onPointerMove={updateEyes}
        onPointerLeave={resetEyes}
        className={sharedClassName}
      >
        {innerContent}
      </Link>
    );
  }

  const { asSpan: _asSpan, ...buttonProps } = props as ButtonProps;
  return (
    <button
      {...buttonProps}
      onPointerMove={updateEyes}
      onPointerLeave={resetEyes}
      className={sharedClassName}
    >
      {innerContent}
    </button>
  );
}
