'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { label: 'Home', icon: 'home', path: '/' },
  { label: 'Explore', icon: 'explore', path: '/attractions' },
  { label: 'Bookings', icon: 'confirmation_number', path: '/bookings' },
  { label: 'Account', icon: 'person', path: '/login' },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  const segments = pathname.split('/');
  const locale = segments[1] === 'en' || segments[1] === 'fr' ? segments[1] : 'en';

  const getHref = (path: string) => {
    if (locale === 'en') return path;
    return `/${locale}${path === '/' ? '' : path}`;
  };

  const getCleanPath = (path: string) => {
    let cleaned = path.replace(/\/$/, '') || '/';
    const parts = cleaned.split('/');
    if (parts.length > 1 && (parts[1] === 'en' || parts[1] === 'fr')) {
      cleaned = '/' + parts.slice(2).join('/');
    }
    return cleaned === '' ? '/' : cleaned;
  };

  const current = getCleanPath(pathname);
  const isActive = (path: string) =>
    path === '/' ? current === '/' : current === path || current.startsWith(path + '/') || (path === '/login' && current === '/register');

  return (
    <nav
      aria-label="Mobile primary"
      className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest/95 px-2 py-1.5 shadow-lift backdrop-blur-xl backdrop-saturate-150 md:hidden"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      {/* Animated moving border beam */}
      <div className="mobile-nav-beam pointer-events-none absolute -inset-[1px] rounded-2xl" aria-hidden="true" />
      <ul className="relative z-10 flex items-center justify-around">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.path);
          return (
            <li key={item.label} className="flex-1">
              <Link
                href={getHref(item.path)}
                aria-current={active ? 'page' : undefined}
                className={`press relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 transition-colors duration-300 ${
                  active ? 'text-primary' : 'text-on-surface-variant'
                }`}
              >
                <span
                  className={`flex h-8 w-14 items-center justify-center rounded-full transition-all duration-500 ease-out-expo ${
                    active ? 'bg-primary/12 ring-1 ring-primary/20' : 'bg-transparent'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[22px] transition-transform duration-500 ease-spring ${
                      active ? 'scale-110' : 'scale-100'
                    }`}
                    style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  >
                    {item.icon}
                  </span>
                </span>
                <span className={`text-[11px] tracking-wide ${active ? 'font-semibold text-ink' : 'font-medium'}`}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
