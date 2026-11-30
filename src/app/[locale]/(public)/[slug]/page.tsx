import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Footer } from '@/components/layout/Footer';
import { HeaderNav } from '@/components/layout/HeaderNav';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';

const PAGES = {
  about: {
    eyebrow: 'Our story',
    title: 'Ghana is better when you know where to look.',
    description:
      'GhanaXplore is a field guide to the places, people and experiences that make Ghana unforgettable.',
    paragraphs: [
      'From coastal forts and rainforest canopies to welcoming communities and local food, we bring Ghana’s destinations together in one place.',
      'Our goal is to make exploring easier: discover places, learn what to expect, and connect with the people who know them best.',
    ],
  },
  support: {
    eyebrow: 'We can help',
    title: 'A little help for the road.',
    description:
      'Find a destination, review its details, or check your trip information from the links below.',
    paragraphs: [
      'For the most current opening hours, prices and access information, please confirm details with the destination before you travel.',
      'GhanaXplore is currently a preview. Account, booking and payment actions shown here may not create a real reservation or charge a payment method.',
    ],
    links: [
      { label: 'Browse attractions', href: '/attractions' },
      { label: 'View my bookings', href: '/bookings' },
    ],
  },
  terms: {
    eyebrow: 'The essentials',
    title: 'Terms of service',
    description: 'A few important notes about using this GhanaXplore preview.',
    paragraphs: [
      'GhanaXplore is a destination discovery experience. Information is provided to help you plan, but details such as opening hours, availability, prices and local conditions can change.',
      'Please confirm arrangements directly with the attraction or tour provider. A booking or payment action in this preview is not a confirmed reservation and does not authorize a charge.',
      'Use this site lawfully and do not submit information you would not want included in a product preview.',
    ],
  },
  privacy: {
    eyebrow: 'Your information',
    title: 'Privacy policy',
    description: 'Here is what to know before entering information in this preview.',
    paragraphs: [
      'The login and registration screens are a frontend preview and do not create or authenticate a live account. Please do not enter a real password or payment details.',
      'Some interactive features may keep demo preferences or content in your browser. You can clear this data using your browser’s site-data controls.',
      'This page describes the current preview only and is not a promise about a future production service.',
    ],
  },
  accessibility: {
    eyebrow: 'Designed for everyone',
    title: 'Accessibility',
    description: 'We want GhanaXplore to be clear and comfortable to use across devices and abilities.',
    paragraphs: [
      'The interface includes keyboard focus indicators and adapts its motion when your device requests reduced motion.',
      'Use the main navigation to reach attractions, bookings and account pages. If something is difficult to use, try the same action from a larger screen or with reduced motion enabled.',
    ],
    links: [{ label: 'Explore attractions', href: '/attractions' }],
  },
  sitemap: {
    eyebrow: 'Find your way',
    title: 'Explore GhanaXplore',
    description: 'Quick links to the main areas of the site.',
    paragraphs: ['Choose a section to continue exploring.'],
    links: [
      { label: 'Home', href: '/' },
      { label: 'Attractions', href: '/attractions' },
      { label: 'My bookings', href: '/bookings' },
      { label: 'Log in', href: '/login' },
      { label: 'Create an account', href: '/register' },
      { label: 'Operator dashboard', href: '/dashboard' },
      { label: 'About us', href: '/about' },
      { label: 'Support', href: '/support' },
    ],
  },
} as const;

type InfoPageSlug = keyof typeof PAGES;

function getLocaleHref(locale: string, path: string) {
  return locale === 'en' ? path : `/${locale}${path === '/' ? '' : path}`;
}

export function generateStaticParams() {
  return Object.keys(PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  if (!Object.prototype.hasOwnProperty.call(PAGES, params.slug)) return {};
  const page = PAGES[params.slug as InfoPageSlug];
  return { title: page.title, description: page.description };
}

export default function InfoPage({
  params,
}: {
  params: { locale: string; slug: string };
}) {
  if (!Object.prototype.hasOwnProperty.call(PAGES, params.slug)) notFound();

  setRequestLocale(params.locale);
  const page = PAGES[params.slug as InfoPageSlug];
  const href = (path: string) => getLocaleHref(params.locale, path);

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <HeaderNav />
      <main className="grain relative mx-auto min-h-[65vh] max-w-5xl px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-outline-variant/75 bg-surface-container-lowest shadow-card">
          <div className="kente-rule" aria-hidden="true" />
          <div className="p-7 sm:p-12">
            <p className="eyebrow text-ocean">{page.eyebrow}</p>
            <h1 className="mt-5 font-display text-4xl font-medium leading-tight tracking-tight text-ink sm:text-5xl">
              {page.title}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-brown">
              {page.description}
            </p>
            <div className="mt-8 space-y-5 border-t border-outline-variant/70 pt-8">
              {page.paragraphs.map((paragraph) => (
                <p key={paragraph} className="max-w-2xl text-base leading-7 text-on-surface-variant">
                  {paragraph}
                </p>
              ))}
            </div>
            {'links' in page && page.links.length > 0 && (
              <nav aria-label="Related pages" className="mt-10 flex flex-wrap gap-3">
                {page.links.map((link, idx) => (
                  <Link
                    key={link.href}
                    href={href(link.href)}
                    className={`press inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium shadow-soft transition hover:shadow-lift ${
                      idx === 0
                        ? 'bg-primary text-white hover:bg-primary-container'
                        : 'border border-outline-variant bg-surface text-ink hover:border-ocean hover:text-ocean'
                    }`}
                  >
                    {link.label}
                    <span className="material-symbols-outlined text-lg" aria-hidden="true">
                      arrow_forward
                    </span>
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
