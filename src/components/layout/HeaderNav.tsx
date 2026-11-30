'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ToggleTheme } from '@/components/lightswind/toggle-theme';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { authApi } from '@/lib/api/auth';
import { getAccessToken } from '@/lib/auth/session';

const LOGO_SRC = '/images/GhanaLogo.png';

const NAV_LINKS = [
  { label: 'Explore', path: '/attractions', icon: 'explore' },
  { label: 'My Bookings', path: '/bookings', icon: 'confirmation_number' },
  { label: 'For Operators', path: '/dashboard', icon: 'storefront' },
];

const POPULAR_SEARCHES = [
  { label: 'Heritage', query: 'heritage', icon: 'account_balance' },
  { label: 'Rainforests', query: 'rainforest', icon: 'forest' },
  { label: 'Wildlife', query: 'safari', icon: 'pets' },
  { label: 'Coast & beaches', query: 'coastal', icon: 'waves' },
];

export function HeaderNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountPortal, setAccountPortal] = useState<string | null>(null);
  const desktopSearchButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSearchButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchPanelRef = useRef<HTMLDivElement>(null);

  const segments = pathname.split('/');
  const locale = segments[1] === 'en' || segments[1] === 'fr' ? segments[1] : 'en';
  const cleanPath = (() => {
    const parts = pathname.split('/');
    const rest = parts[1] === 'en' || parts[1] === 'fr' ? '/' + parts.slice(2).join('/') : pathname;
    return rest.replace(/\/$/, '') || '/';
  })();

  const getHref = (path: string) => {
    if (locale === 'en') return path;
    return `/${locale}${path === '/' ? '' : path}`;
  };

  const isActive = (path: string) => (path === '/' ? cleanPath === '/' : cleanPath.startsWith(path));

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    window.requestAnimationFrame(() => {
      const searchButton = window.matchMedia('(min-width: 768px)').matches
        ? desktopSearchButtonRef.current
        : mobileSearchButtonRef.current;
      searchButton?.focus();
    });
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    let active = true;
    authApi.me(token).then((user) => {
      if (!active) return;
      const role = user.role.toLowerCase();
      setAccountPortal(
        role.includes('admin')
          ? '/admin'
          : ['operator', 'guide', 'community_host', 'investor'].includes(role)
            ? '/dashboard'
            : '/bookings',
      );
    }).catch(() => {
      if (active) setAccountPortal(null);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen || searchOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;

    const focusFrame = window.requestAnimationFrame(() => searchInputRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSearch();
        return;
      }

      if (event.key !== 'Tab') return;
      const focusable = searchPanelRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled])',
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [searchOpen, closeSearch]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(getHref('/attractions') + (q ? `?q=${encodeURIComponent(q)}` : ''));
    setSearchOpen(false);
  };

  const searchFor = (value: string) => {
    setQuery(value);
    router.push(`${getHref('/attractions')}?q=${encodeURIComponent(value)}`);
    setSearchOpen(false);
  };

  return (
    <>
      <header
        className={`sticky top-0 ${searchOpen ? 'z-[70]' : 'z-50'} transition-all duration-500 ease-out-expo ${
          scrolled
            ? 'border-b border-outline-variant/60 bg-surface/90 shadow-[0_1px_0_rgba(13,18,14,0.03),0_12px_32px_-14px_rgba(13,18,14,0.16)] backdrop-blur-xl backdrop-saturate-150'
            : 'border-b border-transparent bg-surface/95 backdrop-blur-sm'
        }`}
      >
        {/* Subtle 7-color Kente accent bar */}
        <div className="kente-rule h-[3px] w-full opacity-95" aria-hidden="true" />
        <div
          className={`mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-4 transition-all duration-500 ease-out-expo md:px-10 lg:px-16 ${
            scrolled ? 'py-2.5' : 'py-3.5 md:py-4'
          }`}
        >
          {/* Brand */}
          <div className="flex items-center gap-8">
            <Link href={getHref('/')} className="group flex items-center gap-2.5" aria-label="GhanaXplore home">
              <span className="relative flex h-10 items-center justify-center transition-transform duration-500 ease-spring group-hover:scale-110 group-hover:rotate-[-6deg]">
                <Image
                  src={LOGO_SRC}
                  alt=""
                  width={160}
                  height={160}
                  priority
                  className="h-10 w-auto object-contain"
                />
              </span>
              <span className="font-display text-[22px] font-semibold tracking-tight text-ink">
                Ghana<span className="text-primary">Xplore</span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    href={getHref(link.path)}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative rounded-full px-4 py-2 text-[14px] font-medium transition-all duration-300 ${
                      active
                        ? 'bg-primary/10 text-primary'
                        : 'text-on-surface-variant hover:bg-sand/70 hover:text-ink'
                    }`}
                  >
                    {link.label}
                    <span
                      className={`absolute bottom-1 left-1/2 h-[2px] -translate-x-1/2 rounded-full bg-gradient-to-r from-primary via-gold to-sunset transition-all duration-500 ease-out-expo ${
                        active ? 'w-6 opacity-100' : 'w-0 opacity-0 group-hover:w-3 group-hover:opacity-50'
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 md:flex">
            <ToggleTheme animationType="round-morph" duration={600} aria-label="Toggle color theme" />
            <button
              ref={desktopSearchButtonRef}
              type="button"
              onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
              aria-label="Search places and tours"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              aria-controls="site-search-dialog"
              className="press flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant/70 bg-surface-container-lowest text-on-surface shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary hover:shadow-card focus-visible:outline-none"
            >
              <span className="material-symbols-outlined text-[21px]" aria-hidden="true">search</span>
            </button>

            {accountPortal ? (
              <Link
                href={getHref(accountPortal)}
                className="press group relative inline-flex items-center gap-1.5 overflow-hidden rounded-full bg-ink px-5 py-2.5 text-[14px] font-medium text-white shadow-soft transition-all duration-300 hover:bg-primary hover:shadow-lift"
              >
                {accountPortal === '/admin' ? 'Admin portal' : accountPortal === '/dashboard' ? 'Operator portal' : 'My bookings'}
                <span className="material-symbols-outlined text-[18px] text-gold transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            ) : (
              <>
                <Link
                  href={getHref('/login')}
                  className="rounded-full px-4 py-2 text-[14px] font-medium text-on-surface-variant transition-all duration-300 hover:bg-sand/70 hover:text-ink"
                >
                  Log in
                </Link>
                <CreepyButton
                  href={getHref('/register')}
                  heightClassName="h-[42px]"
                  className="rounded-full"
                  coverClassName="border-transparent bg-ink px-5 text-[14px] font-medium text-white shadow-soft group-hover:bg-primary group-hover:shadow-lift"
                >
                  <span>Get started</span>
                  <span className="material-symbols-outlined text-[18px] text-gold transition-transform duration-300 group-hover:translate-x-0.5">
                    arrow_forward
                  </span>
                </CreepyButton>
              </>
            )}
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-1 md:hidden">
            <ToggleTheme animationType="round-morph" duration={600} aria-label="Toggle color theme" className="mr-1 h-9 w-9 border-transparent bg-transparent shadow-none hover:bg-surface-container" />
            <button
              ref={mobileSearchButtonRef}
              type="button"
              onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
              aria-label="Search places and tours"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              aria-controls="site-search-dialog"
              className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container"
            >
              <span className="material-symbols-outlined" aria-hidden="true">search</span>
            </button>
            <button
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => {
                setSearchOpen(false);
                setMenuOpen((open) => !open);
              }}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container"
            >
              <span className="sr-only">Menu</span>
              <span
                className={`absolute h-[1.5px] w-5 rounded-full bg-current transition-all duration-300 ease-out-expo ${
                  menuOpen ? 'rotate-45' : '-translate-y-[4px]'
                }`}
              />
              <span
                className={`absolute h-[1.5px] rounded-full bg-current transition-all duration-300 ease-out-expo ${
                  menuOpen ? 'w-5 -rotate-45' : 'w-3.5 translate-y-[4px]'
                }`}
              />
            </button>
          </div>
        </div>
        {searchOpen && (
          <div
            ref={searchPanelRef}
            id="site-search-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="site-search-title"
            className="search-panel-enter absolute left-0 right-0 top-full z-[60] border-b border-transparent bg-transparent"
          >
            <div className="mx-auto max-w-5xl px-4 py-5 sm:py-7 md:px-10 lg:px-16">
              <div className="rounded-3xl border border-[#e8e1d4] bg-white p-5 text-[#172117] shadow-[0_24px_70px_-30px_rgba(12,24,16,.5)] dark:border-[#34443a] dark:bg-[#111714] dark:text-[#eef4ec] dark:shadow-[0_24px_70px_-30px_rgba(0,0,0,.8)] sm:p-7">
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="eyebrow mb-2 text-[#0b6623] dark:text-[#8de29e]">Discover Ghana</p>
                    <h2 id="site-search-title" className="font-display text-[24px] font-medium tracking-tight text-[#172117] dark:text-[#eef4ec] sm:text-[28px]">
                      Where would you like to explore?
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={closeSearch}
                    aria-label="Close search"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e8e1d4] bg-white text-[#536056] transition-colors hover:border-[#0b6623]/35 hover:bg-[#f5f3ed] hover:text-[#0b6623] dark:border-[#3a4b40] dark:bg-[#202a23] dark:text-[#c2cbbf] dark:hover:border-[#79bd7d]/60 dark:hover:bg-[#29382e] dark:hover:text-[#a7edb2]"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
                  </button>
                </div>

                <form onSubmit={onSearch} role="search" className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[21px] text-[#0b6623] dark:text-[#8de29e]" aria-hidden="true">
                      search
                    </span>
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search places, regions or experiences…"
                      aria-label="Search places, regions or experiences"
                      className="h-14 w-full rounded-2xl border border-[#ddd7ca] bg-white px-12 pr-4 text-[15px] text-[#172117] shadow-[inset_0_1px_2px_rgba(23,33,23,.06)] transition placeholder:text-[#858c82] focus:border-[#0b6623] focus:outline-none focus:ring-4 focus:ring-[#0b6623]/10 dark:border-[#3a4b40] dark:bg-[#1a231d] dark:text-[#eef4ec] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,.25)] dark:placeholder:text-[#9ba89b] dark:focus:border-[#79bd7d] dark:focus:ring-[#79bd7d]/15"
                    />
                  </div>
                  <CreepyButton
                    type="submit"
                    coverClassName="border-[#d5dc8c]/70 bg-gradient-to-r from-[#0b6623] via-[#61a83b] to-[#f0c94a] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.24),0_8px_20px_-12px_rgba(5,44,22,.7)]"
                  >
                    <span className="whitespace-nowrap">Search Ghana</span>
                    <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">arrow_forward</span>
                  </CreepyButton>
                </form>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <p className="shrink-0 text-[12px] font-medium text-[#536056] dark:text-[#b4bfb3]">Popular searches</p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_SEARCHES.map((item) => (
                      <button
                        key={item.query}
                        type="button"
                        onClick={() => searchFor(item.query)}
                        className="press inline-flex items-center gap-2 rounded-full border border-[#e8e1d4] bg-[#f7f5ef] px-3.5 py-2 text-[12px] font-medium text-[#536056] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0b6623]/35 hover:bg-[#eef4ec] hover:text-[#0b6623] dark:border-[#3a4b40] dark:bg-[#202a23] dark:text-[#c2cbbf] dark:hover:border-[#79bd7d]/60 dark:hover:bg-[#29382e] dark:hover:text-[#a7edb2]"
                      >
                        <span className="material-symbols-outlined text-[16px] text-[#0b6623] dark:text-[#8de29e]" aria-hidden="true">{item.icon}</span>
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {searchOpen && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close search"
          onClick={closeSearch}
          className="fixed inset-0 z-[60] cursor-default bg-transparent backdrop-blur-[5px] animate-fade-in"
        />
      )}

      {/* Mobile menu sheet */}
      <div
        className={`fixed inset-0 z-40 md:hidden ${menuOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
        aria-hidden={!menuOpen}
      >
        {/* Backdrop */}
        <div
          className={`absolute inset-0 bg-ink/40 backdrop-blur-sm transition-opacity duration-500 ${menuOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={() => setMenuOpen(false)}
        />

        {/* Menu panel */}
        <div
          className={`absolute inset-x-0 top-0 rounded-b-3xl bg-surface px-6 pb-8 pt-6 shadow-lift transition-all duration-500 ease-out-expo ${
            menuOpen ? 'translate-y-0' : '-translate-y-full'
          }`}
        >
          {/* Logo in menu */}
          <div className="mb-6 flex items-center justify-between">
            <Link href={getHref('/')} className="inline-flex items-center gap-2.5" aria-label="GhanaXplore home">
              <Image
                src={LOGO_SRC}
                alt=""
                width={160}
                height={160}
                className="h-9 w-auto object-contain"
              />
              <span className="font-display text-[20px] font-semibold tracking-tight text-on-surface">
                Ghana<span className="text-primary">Xplore</span>
              </span>
            </Link>
            <button
              onClick={() => setMenuOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container"
              aria-label="Close menu"
            >
              <span className="material-symbols-outlined text-[22px]">close</span>
            </button>
          </div>

          <nav className="flex flex-col" aria-label="Mobile">
            {[{ label: 'Home', path: '/', icon: 'home' }, ...NAV_LINKS].map((link, i) => (
              <Link
                key={link.path}
                href={getHref(link.path)}
                tabIndex={menuOpen ? 0 : -1}
                className={`flex items-center justify-between border-b border-outline-variant/50 py-4 transition-all duration-500 ease-out-expo ${
                  isActive(link.path) ? 'text-primary' : 'text-on-surface'
                } ${menuOpen ? 'translate-x-0 opacity-100' : '-translate-x-4 opacity-0'}`}
                style={{ transitionDelay: menuOpen ? `${100 + i * 60}ms` : '0ms' }}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`material-symbols-outlined text-[20px] ${isActive(link.path) ? 'text-primary' : 'text-on-surface-variant'}`}
                    aria-hidden="true"
                  >
                    {link.icon}
                  </span>
                  <span className="font-display text-xl font-medium">{link.label}</span>
                </span>
                <span className="material-symbols-outlined text-[18px] text-outline">arrow_outward</span>
              </Link>
            ))}
          </nav>

          <div className="mt-6 grid grid-cols-2 gap-3">
            {accountPortal ? (
              <Link
                href={getHref(accountPortal)}
                tabIndex={menuOpen ? 0 : -1}
                className="press col-span-2 rounded-full bg-primary py-3 text-center text-[15px] font-medium text-on-primary shadow-soft transition-all hover:shadow-lift"
              >
                {accountPortal === '/admin' ? 'Open admin portal' : accountPortal === '/dashboard' ? 'Open operator portal' : 'View my bookings'}
              </Link>
            ) : (
              <>
                <Link
                  href={getHref('/login')}
                  tabIndex={menuOpen ? 0 : -1}
                  className="press rounded-full border border-outline-variant py-3 text-center text-[15px] font-medium text-on-surface transition-colors hover:border-primary hover:text-primary"
                >
                  Log in
                </Link>
                <Link
                  href={getHref('/register')}
                  tabIndex={menuOpen ? 0 : -1}
                  className="press rounded-full bg-primary py-3 text-center text-[15px] font-medium text-on-primary shadow-soft transition-all hover:shadow-lift"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          {/* Trust badge at bottom */}
          <div
            className={`mt-6 flex items-center gap-2 rounded-xl border border-outline-variant/60 bg-surface-container-lowest px-4 py-3 transition-all duration-500 ease-out-expo ${
              menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
            }`}
            style={{ transitionDelay: menuOpen ? '400ms' : '0ms' }}
          >
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">verified</span>
            <p className="text-[12px] leading-snug text-on-surface-variant">
              <span className="font-medium text-on-surface">Official listing partner</span>
              {' · '}Ghana Tourism Authority
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
