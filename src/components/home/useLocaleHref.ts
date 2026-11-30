'use client';

import { usePathname } from 'next/navigation';

/**
 * Prefixes internal paths with the active locale (as-needed strategy:
 * the default `en` locale has no prefix). Mirrors HeaderNav's helper.
 */
export function useLocaleHref() {
  const pathname = usePathname() ?? '/';
  const segment = pathname.split('/')[1];
  const locale = segment === 'en' || segment === 'fr' ? segment : 'en';

  return (path: string) => {
    if (locale === 'en') return path;
    return `/${locale}${path === '/' ? '' : path}`;
  };
}
