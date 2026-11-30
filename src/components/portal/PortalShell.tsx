'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ToggleTheme } from '@/components/lightswind/toggle-theme';
import { useLocaleHref } from '@/components/home/useLocaleHref';
import { authApi } from '@/lib/api/auth';
import { notificationsApi } from '@/lib/api/notifications';
import { clearAccessToken, getAccessToken } from '@/lib/auth/session';

/* ------------------------------------------------------------------ */
/*  Navigation config                                                  */
/* ------------------------------------------------------------------ */

interface NavItem {
  label: string;
  icon: string;
  href: string;
}

const OPERATOR_NAV: NavItem[] = [
  { label: 'Overview', icon: 'space_dashboard', href: '/dashboard' },
  { label: 'Attractions', icon: 'landscape', href: '/operator/attractions' },
  { label: 'Bookings', icon: 'confirmation_number', href: '/operator/bookings' },
  { label: 'Analytics', icon: 'monitoring', href: '/operator/analytics' },
  { label: 'Settings', icon: 'tune', href: '/operator/settings' },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'National Analytics', icon: 'monitoring', href: '/admin' },
  { label: 'Operator Verification', icon: 'verified_user', href: '/admin/operator-verification' },
  { label: 'Content Moderation', icon: 'gavel', href: '/admin/content-moderation' },
  { label: 'Tourism Reports', icon: 'description', href: '/admin/revenue-tracking' },
  { label: 'Portal Settings', icon: 'tune', href: '/admin/settings' },
];

const PORTALS = {
  operator: {
    nav: OPERATOR_NAV,
    label: 'Operator',
    user: { name: 'Kwame Mensah', meta: 'Labadi Beach Resort', initials: 'KM' },
    home: '/dashboard',
  },
  admin: {
    nav: ADMIN_NAV,
    label: 'GTA Admin',
    user: { name: 'Ama Owusu', meta: 'Ghana Tourism Authority', initials: 'AO' },
    home: '/admin',
  },
} as const;

export type Portal = keyof typeof PORTALS;

export interface Crumb {
  label: string;
  href?: string;
}

interface PortalShellProps {
  portal: Portal;
  children: ReactNode;
  /** Breadcrumb trail shown in the sticky top bar. Last item is the current page. */
  breadcrumbs?: Crumb[];
  /** Extra controls rendered on the right of the top bar (before notifications). */
  topBarActions?: ReactNode;
  /** Override which nav href is highlighted (defaults to longest pathname match). */
  activeHref?: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function Icon({ name, className = '', filled = false }: { name: string; className?: string; filled?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
    >
      {name}
    </span>
  );
}

function stripLocale(pathname: string) {
  const parts = pathname.split('/');
  const rest = parts[1] === 'en' || parts[1] === 'fr' ? '/' + parts.slice(2).join('/') : pathname;
  return rest.replace(/\/$/, '') || '/';
}

function Logo({ dark }: { dark: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative flex h-10 items-center justify-center">
        <Image src="/images/GhanaLogo.png" alt="" width={160} height={160} priority className="h-10 w-auto object-contain" />
      </span>
      <span className={`font-display text-[22px] font-semibold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>
        Ghana<span className={dark ? 'text-gold' : 'text-primary'}>Xplore</span>
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Shell                                                              */
/* ------------------------------------------------------------------ */

export function PortalShell({ portal, children, breadcrumbs = [], topBarActions, activeHref }: PortalShellProps) {
  const config = PORTALS[portal];
  const dark = portal === 'admin';
  const pathname = usePathname();
  const router = useRouter();
  const href = useLocaleHref();
  const current = stripLocale(pathname);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [portalUser, setPortalUser] = useState<{ name: string; meta: string; initials: string }>(config.user);
  const [unreadCount, setUnreadCount] = useState<number>(1);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;
    let cancelled = false;
    authApi
      .me(token)
      .then((user) => {
        if (cancelled) return;
        const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
        const initials = `${user.first_name?.[0] ?? ''}${user.last_name?.[0] ?? ''}`.toUpperCase() || config.user.initials;
        const roleLabel = user.role ? user.role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : config.label;
        setPortalUser({
          name: fullName || user.email,
          meta: roleLabel,
          initials,
        });
      })
      .catch(() => {
        // Keep fallback user display when unauthenticated or offline.
      });

    notificationsApi
      .unreadCount(token)
      .then((res) => {
        if (!cancelled) setUnreadCount(res.unread_count);
      })
      .catch(() => {
        // Ignore notification count failure.
      });

    return () => {
      cancelled = true;
    };
  }, [config.label, config.user.initials]);

  const handleLogout = async () => {
    const token = getAccessToken();
    if (token) {
      await authApi.logout(token).catch(() => {});
    }
    clearAccessToken();
    router.push(href('/login'));
  };

  const active =
    activeHref ??
    [...config.nav]
      .sort((a, b) => b.href.length - a.href.length)
      .find((item) => current === item.href || current.startsWith(item.href + '/'))?.href ??
    config.home;

  useEffect(() => setDrawerOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const sidebarTone = dark
    ? 'bg-ink text-white/70 border-white/5'
    : 'bg-surface-container-low text-on-surface-variant border-outline-variant/60';

  const navList = (onNavigate?: () => void) => (
    <ul className="flex flex-col gap-0.5">
      {config.nav.map((item, i) => {
        const isActive = item.href === active;
        return (
          <li key={item.href} style={{ ['--i' as string]: i }}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? 'page' : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-all duration-300 ${
                isActive
                  ? dark
                    ? 'bg-white/10 text-white'
                    : 'bg-surface-container-lowest text-on-surface shadow-soft'
                  : dark
                    ? 'hover:bg-white/5 hover:text-white'
                    : 'hover:bg-surface-container hover:text-on-surface'
              }`}
            >
              <span
                className={`absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full transition-all duration-500 ease-out-expo ${
                  isActive ? (dark ? 'bg-secondary-container opacity-100' : 'bg-primary opacity-100') : 'scale-y-0 opacity-0'
                }`}
              />
              <Icon
                name={item.icon}
                filled={isActive}
                className={`text-[20px] transition-transform duration-300 group-hover:scale-110 ${
                  isActive ? (dark ? 'text-secondary-container' : 'text-primary') : ''
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );

  const userCard = (
    <div className={`flex items-center gap-3 rounded-xl p-2.5 ${dark ? 'bg-white/5' : 'bg-surface-container-lowest border border-outline-variant/60'}`}>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
          dark ? 'bg-secondary-container text-on-secondary-fixed' : 'bg-primary text-on-primary'
        }`}
      >
        {portalUser.initials}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[13px] font-semibold ${dark ? 'text-white' : 'text-on-surface'}`}>
          {portalUser.name}
        </span>
        <span className="block truncate text-[12px] opacity-70">{portalUser.meta}</span>
      </span>
      <button
        type="button"
        onClick={handleLogout}
        aria-label="Sign out"
        title="Sign out"
        className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${dark ? 'hover:bg-white/10' : 'hover:bg-surface-container'}`}
      >
        <Icon name="logout" className="text-[18px]" />
      </button>
    </div>
  );

  const sidebarBody = (onNavigate?: () => void) => (
    <>
      <div className="kente-rule h-[3px] w-full shrink-0" aria-hidden="true" />
      <div className="flex items-center justify-between px-5 pb-5 pt-5">
        <Link href={config.home} onClick={onNavigate}>
          <Logo dark={dark} />
        </Link>
      </div>
      <div className="px-5 pb-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${
            dark ? 'border border-gold/25 bg-white/5 text-gold' : 'border border-primary/15 bg-primary/[0.08] text-primary'
          }`}
        >
          <Icon name={dark ? 'shield_person' : 'verified'} filled className="text-[14px]" />
          {dark ? 'GTA Admin' : 'GTA Verified'}
        </span>
      </div>
      <nav aria-label={`${config.label} navigation`} className="flex-1 overflow-y-auto px-3 py-2">
        <p className={`px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] ${dark ? 'text-white/35' : 'text-outline'}`}>
          Workspace
        </p>
        {navList(onNavigate)}
        {portal === 'operator' && (
          <Link
            href="/operator/attractions#add-attraction"
            onClick={onNavigate}
            className="press group mt-6 flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary"
          >
            <Icon name="add" className="text-[18px] transition-transform duration-300 group-hover:rotate-90" />
            New attraction
          </Link>
        )}
      </nav>
      <div className="p-3">{userCard}</div>
    </>
  );

  return (
    <div className="min-h-screen bg-background text-on-surface">
      {/* Desktop sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r lg:flex ${sidebarTone}`}>
        {sidebarBody()}
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-[70] lg:hidden ${drawerOpen ? '' : 'pointer-events-none'}`} aria-hidden={!drawerOpen}>
        <div
          onClick={() => setDrawerOpen(false)}
          className={`absolute inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity duration-500 ${drawerOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        <aside
          className={`absolute inset-y-0 left-0 flex w-[min(19rem,86vw)] flex-col border-r shadow-lift transition-transform duration-500 ease-out-expo ${sidebarTone} ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
            className={`absolute right-3 top-5 flex h-9 w-9 items-center justify-center rounded-lg ${dark ? 'hover:bg-white/10' : 'hover:bg-surface-container'}`}
          >
            <Icon name="close" className="text-[20px]" />
          </button>
          {sidebarBody(() => setDrawerOpen(false))}
        </aside>
      </div>

      {/* Main column */}
      <div className="lg:pl-64">
        <header
          className={`sticky top-0 z-30 flex h-16 items-center gap-3 px-4 transition-[background-color,box-shadow,border-color] duration-300 sm:px-6 lg:px-10 ${
            scrolled
              ? 'border-b border-outline-variant/60 bg-background/85 backdrop-blur-xl backdrop-saturate-150'
              : 'border-b border-transparent bg-background'
          }`}
        >
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            className="-ml-1 flex h-10 w-10 items-center justify-center rounded-xl text-on-surface transition-colors hover:bg-surface-container lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <Link href={config.home} className="lg:hidden" aria-label="GhanaXplore dashboard">
            <Logo dark={dark} />
          </Link>

          {breadcrumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-[13px] lg:flex">
              <span className="text-outline">{config.label}</span>
              {breadcrumbs.map((crumb, i) => {
                const last = i === breadcrumbs.length - 1;
                return (
                  <span key={`${crumb.label}-${i}`} className="flex min-w-0 items-center gap-1.5">
                    <Icon name="chevron_right" className="text-[16px] text-outline-variant" />
                    {crumb.href && !last ? (
                      <Link href={crumb.href} className="truncate text-on-surface-variant transition-colors hover:text-primary">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className={`truncate ${last ? 'font-medium text-on-surface' : 'text-on-surface-variant'}`}>
                        {crumb.label}
                      </span>
                    )}
                  </span>
                );
              })}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            {topBarActions}
            <ToggleTheme
              animationType="round-morph"
              duration={600}
              aria-label="Toggle color theme"
              className="mr-1 h-9 w-9 border-transparent bg-transparent shadow-none hover:bg-surface-container"
            />
            <button
              type="button"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-sand/70 hover:text-ink"
            >
              <Icon name="notifications" className="text-[22px]" />
              {unreadCount > 0 && (
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-sunset ring-2 ring-background" />
              )}
            </button>
            <span
              className={`hidden h-9 w-9 items-center justify-center rounded-full text-[12px] font-semibold sm:flex ${
                dark ? 'bg-ink text-gold ring-1 ring-gold/30' : 'bg-primary text-on-primary'
              }`}
              aria-hidden="true"
            >
              {portalUser.initials}
            </span>
          </div>
        </header>

        <main className="px-4 pb-16 pt-4 sm:px-6 lg:px-10 lg:pt-6">
          <div className="mx-auto w-full max-w-[1280px]">{children}</div>
        </main>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Shared page heading                                                */
/* ------------------------------------------------------------------ */

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0 animate-fade-up">
        {eyebrow && <p className="eyebrow mb-3 text-primary">{eyebrow}</p>}
        <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-tight text-on-surface md:text-[38px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-on-surface-variant">{description}</p>}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 animate-fade-up" style={{ animationDelay: '80ms' }}>
          {actions}
        </div>
      )}
    </div>
  );
}
