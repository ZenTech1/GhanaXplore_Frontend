'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { PortalShell, PageHeading } from '@/components/portal/PortalShell';
import { CountUp } from '@/components/ui/CountUp';
import { Reveal } from '@/components/ui/Reveal';
import { type Attraction, type AttractionStatus, initialAttractions } from './operatorAttractionData';
import { getAttraction } from './operatorAttractionStorage';
import {
  Icon,
  Pill,
  Progress,
  Sparkline,
  Toast,
  attractionStatusLabel,
  attractionStatusTone,
  btnPrimary,
  btnSecondary,
  cardClass,
  useToast,
} from './operatorAttractionsUi';

type Tab = 'overview' | 'photos' | 'reviews';

function sparkFromPath(path?: string) {
  if (!path) return [];
  const nums = path.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
  const ys: number[] = [];
  for (let i = 1; i < nums.length; i += 2) ys.push(20 - nums[i]);
  return ys;
}

function formatTime(value: string) {
  const [h, m] = value.split(':').map(Number);
  if (!Number.isFinite(h)) return value;
  const suffix = h >= 12 ? 'pm' : 'am';
  return `${((h + 11) % 12) + 1}:${String(m ?? 0).padStart(2, '0')} ${suffix}`;
}

/* Illustrative rating split for listings with reviews. */
const ratingSplit = [82, 12, 4, 1, 1];

export function OperatorAttractionDetails({ id }: { id: string }) {
  const [attraction, setAttraction] = useState<Attraction | undefined>(() => initialAttractions.find((item) => item.id === id));
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<Tab>('overview');
  const [selectedImage, setSelectedImage] = useState<number | null>(null);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const { toast, show, dismiss } = useToast();
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ overview: null, photos: null, reviews: null });
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useEffect(() => {
    try {
      setAttraction(getAttraction(id));
    } catch (caught) {
      setLoadError(caught instanceof Error ? caught.message : 'Unable to load saved attraction edits.');
    }
  }, [id]);

  useEffect(() => {
    const update = () => {
      const node = tabRefs.current[tab];
      if (node) setIndicator({ left: node.offsetLeft, width: node.offsetWidth });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [tab, attraction]);

  const gallery = attraction
    ? attraction.gallery?.length
      ? attraction.gallery
      : attraction.image
        ? [{ src: attraction.image, alt: attraction.imageAlt }]
        : []
    : [];

  useEffect(() => {
    if (selectedImage === null && !confirmArchive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedImage(null);
        setConfirmArchive(false);
      }
      if (selectedImage !== null && gallery.length > 1) {
        if (e.key === 'ArrowRight') setSelectedImage((i) => (i === null ? i : (i + 1) % gallery.length));
        if (e.key === 'ArrowLeft') setSelectedImage((i) => (i === null ? i : (i - 1 + gallery.length) % gallery.length));
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedImage, confirmArchive, gallery.length]);

  const crumbs = [{ label: 'Attractions', href: '/operator/attractions' }, { label: attraction?.name ?? 'Not found' }];

  if (loadError || !attraction) {
    return (
      <PortalShell portal="operator" breadcrumbs={crumbs}>
        <div className={`${cardClass} mx-auto mt-10 flex max-w-lg flex-col items-center px-6 py-14 text-center animate-fade-up`}>
          <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${loadError ? 'bg-error/10 text-error' : 'bg-sand text-primary'}`}>
            <Icon name={loadError ? 'error' : 'location_off'} className="text-[28px]" />
          </span>
          <h1 className="mt-5 font-display text-[26px] font-medium tracking-tight">
            {loadError ? 'We couldn’t load this listing' : 'Attraction not found'}
          </h1>
          <p role={loadError ? 'alert' : undefined} className="mt-2 text-[14px] text-on-surface-variant">
            {loadError || 'This listing may have been removed, or the link is out of date.'}
          </p>
          <Link href="/operator/attractions" className={`${btnPrimary} mt-6`}>
            <Icon name="arrow_back" className="text-[18px]" />
            Back to attractions
          </Link>
        </div>
      </PortalShell>
    );
  }

  const current = attraction;
  const reviews = current.reviews ?? [];
  const reviewCount = current.reviewCount ?? reviews.length;
  const name = current.detailTitle ?? current.name;
  const isLive = current.status === 'Live';
  const spark = sparkFromPath(current.chartPath);
  const down = current.trend !== null && current.trend < 0;

  function setStatus(status: AttractionStatus, message: string) {
    setAttraction((a) => (a ? { ...a, status } : a));
    show(message, status === 'Live' ? 'success' : 'info');
  }

  const stats = [
    { label: 'Bookings', value: current.bookings, node: current.bookings !== null ? <CountUp value={current.bookings} /> : '—', note: 'all time' },
    { label: 'Average rating', value: current.rating, node: current.rating !== null ? <CountUp value={current.rating} decimals={1} /> : '—', note: `${reviewCount} reviews` },
    { label: 'Revenue', value: current.revenue, node: current.revenue != null ? <CountUp value={current.revenue} prefix="₵" /> : '—', note: 'this month' },
    { label: 'Entry fee', value: current.entryFee, node: current.entryFee != null ? <CountUp value={current.entryFee} prefix="₵" /> : '—', note: 'per adult' },
  ];

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'photos', label: 'Photos', count: gallery.length },
    { key: 'reviews', label: 'Reviews', count: reviewCount },
  ];

  return (
    <PortalShell portal="operator" breadcrumbs={crumbs}>
      <PageHeading
        eyebrow={`${current.category} · ${current.region ?? current.location.split(',').pop()?.trim() ?? ''}`}
        title={name}
        description={
          <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-2">
            <Pill tone={attractionStatusTone[current.status]}>{attractionStatusLabel(current.status)}</Pill>
            <span className="inline-flex items-center gap-1"><Icon name="location_on" className="text-[17px]" />{current.location}</span>
          </span>
        }
        actions={
          <>
            {current.status === 'Live' || current.status === 'Paused' ? (
              <button
                type="button"
                onClick={() => (isLive ? setConfirmArchive(true) : setStatus('Live', `${current.name} is live and taking bookings again.`))}
                className={btnSecondary}
              >
                <Icon name={isLive ? 'inventory_2' : 'unarchive'} className="text-[18px]" />
                {isLive ? 'Archive' : 'Restore'}
              </button>
            ) : null}
            <Link href={`/operator/attractions/${id}/edit`} className={btnPrimary}>
              <Icon name="edit" className="text-[18px]" />
              Edit listing
            </Link>
          </>
        }
      />

      {/* Hero */}
      <section aria-label="Listing photos" className="grid gap-2 animate-fade-up sm:grid-cols-4 sm:grid-rows-2" style={{ animationDelay: '120ms' }}>
        <button
          type="button"
          onClick={() => gallery.length && setSelectedImage(0)}
          aria-label={gallery.length ? 'Open photo viewer' : undefined}
          disabled={!gallery.length}
          className={`group relative aspect-[16/10] overflow-hidden rounded-2xl bg-sand sm:row-span-2 sm:aspect-auto sm:h-[420px] ${gallery.length > 1 ? "sm:col-span-3" : "sm:col-span-4"}`}
        >
          <span className="img-zoom absolute inset-0">
            {current.image ? (
              <img src={current.image} alt={current.imageAlt} className="h-full w-full object-cover" />
            ) : (
              <span className="grain flex h-full w-full flex-col items-center justify-center gap-2 text-primary/60">
                <Icon name="add_photo_alternate" className="text-[44px]" />
                <span className="text-[13px] font-medium text-on-surface-variant">No cover photo yet</span>
              </span>
            )}
          </span>
          {current.image && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink/55 px-3 py-1.5 text-[12px] font-medium text-white backdrop-blur-md">
              <Icon name="photo_library" className="text-[16px]" />
              {gallery.length} photo{gallery.length === 1 ? '' : 's'}
            </span>
          )}
        </button>
        {gallery.slice(1, 3).map((image, i) => (
          <button
            key={`${image.src}-${i}`}
            type="button"
            onClick={() => setSelectedImage(i + 1)}
            aria-label={`View photo: ${image.alt}`}
            className="group relative hidden overflow-hidden rounded-2xl bg-sand sm:block"
          >
            <span className="img-zoom absolute inset-0">
              <img src={image.src} alt={image.alt} className="h-full w-full object-cover" />
            </span>
            {i === 1 && gallery.length > 3 && (
              <span className="absolute inset-0 flex items-center justify-center bg-ink/45 text-[15px] font-medium text-white">+{gallery.length - 3} more</span>
            )}
          </button>
        ))}
      </section>

      {/* Stats */}
      <section aria-label="Performance summary" className={`${cardClass} stagger mt-6 grid grid-cols-2 lg:grid-cols-4`}>
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            style={{ ['--i' as string]: i }}
            className={`p-5 ${i % 2 === 1 ? 'border-l border-outline-variant/60' : ''} ${i >= 2 ? 'border-t border-outline-variant/60 lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}
          >
            <p className="text-[13px] text-on-surface-variant">{stat.label}</p>
            <p className="mt-2 flex items-center gap-1.5 font-display text-[26px] font-medium leading-none tracking-tight sm:text-[28px]">
              {stat.node}
              {stat.label === 'Average rating' && current.rating !== null && <Icon name="star" filled className="text-[18px] text-secondary-container" />}
            </p>
            <p className="mt-1.5 text-[12px] text-outline">{stat.note}</p>
          </div>
        ))}
      </section>

      {/* Tabs */}
      <div className="relative mt-8 border-b border-outline-variant/70">
        <div role="tablist" aria-label="Listing sections" className="hide-scrollbar flex gap-6 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              ref={(node) => { tabRefs.current[t.key] = node; }}
              type="button"
              role="tab"
              id={`tab-${t.key}`}
              aria-selected={tab === t.key}
              aria-controls={`panel-${t.key}`}
              onClick={() => setTab(t.key)}
              className={`flex shrink-0 items-center gap-2 pb-3 pt-1 text-[14px] font-medium transition-colors ${tab === t.key ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              {t.label}
              {t.count !== undefined && (
                <span className={`tabular rounded-full px-1.5 py-px text-[11px] ${tab === t.key ? 'bg-primary/10 text-primary' : 'bg-surface-container text-outline'}`}>{t.count}</span>
              )}
            </button>
          ))}
        </div>
        <span
          aria-hidden="true"
          className="absolute -bottom-px h-[2px] rounded-full bg-primary transition-all duration-500 ease-out-expo"
          style={{ left: indicator.left, width: indicator.width }}
        />
      </div>

      <div className="pb-24 pt-6 lg:pb-0">
        {tab === 'overview' && (
          <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="grid gap-6 animate-fade-in lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-6">
              <section className={`${cardClass} p-5 sm:p-7`}>
                <h2 className="text-[15px] font-semibold">About this attraction</h2>
                <p className="mt-3 max-w-prose text-[15px] leading-7 text-on-surface-variant">
                  {current.description || 'No description yet. A two or three sentence description that mentions what visitors will see, hear and do usually lifts conversion.'}
                </p>
                {current.amenities?.length ? (
                  <>
                    <h3 className="mt-6 text-[13px] font-medium text-on-surface-variant">On site</h3>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {current.amenities.map((a) => (
                        <li key={a} className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/70 px-3 py-1 text-[13px]">
                          <Icon name="check" className="text-[15px] text-primary" />
                          {a}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </section>

              {current.trend !== null && spark.length > 1 && (
                <Reveal className={`${cardClass} p-5 sm:p-7`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-semibold">Booking trend</h2>
                      <p className="mt-0.5 text-[13px] text-on-surface-variant">Last 30 days</p>
                    </div>
                    <span className={`tabular inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[12px] font-semibold ${down ? 'bg-error/10 text-error' : 'bg-primary/10 text-primary'}`}>
                      <Icon name={down ? 'south_east' : 'north_east'} className="text-[14px]" />
                      {current.trend > 0 ? '+' : ''}{current.trend}%
                    </span>
                  </div>
                  <Sparkline points={spark} tone={down ? 'error' : 'primary'} className="mt-5 h-28 w-full" />
                  {down && (
                    <p className="mt-4 border-t border-outline-variant/60 pt-4 text-[13px] text-on-surface-variant">
                      Bookings dip in the rainy season. Listings with an updated photo set and clear wet-weather hours recover faster.
                    </p>
                  )}
                </Reveal>
              )}
            </div>

            <aside className="space-y-6">
              <section className={`${cardClass} p-5 sm:p-6`}>
                <h2 className="text-[15px] font-semibold">Listing details</h2>
                <dl className="mt-3 divide-y divide-outline-variant/60 text-[14px]">
                  {[
                    ['Category', current.category],
                    ['Location', current.location],
                    ['GPS', current.coordinates ?? '—'],
                    ['Status', attractionStatusLabel(current.status)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 py-2.5">
                      <dt className="text-on-surface-variant">{k}</dt>
                      <dd className="text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className={`${cardClass} p-5 sm:p-6`}>
                <h2 className="text-[15px] font-semibold">Opening hours</h2>
                {current.schedule ? (
                  <dl className="mt-3 divide-y divide-outline-variant/60 text-[14px]">
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="text-on-surface-variant">Mon – Fri</dt>
                      <dd className="tabular font-medium">{formatTime(current.schedule.weekdays.open)} – {formatTime(current.schedule.weekdays.close)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="text-on-surface-variant">Sat – Sun</dt>
                      <dd className="tabular font-medium">{formatTime(current.schedule.weekends.open)} – {formatTime(current.schedule.weekends.close)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="text-on-surface-variant">Public holidays</dt>
                      <dd className="font-medium">{current.schedule.publicHolidaysOpen ? 'Open' : 'Closed'}</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-2 text-[13px] text-on-surface-variant">
                    No hours set.{' '}
                    <Link href={`/operator/attractions/${id}/edit`} className="link-underline font-medium text-primary">Add opening hours</Link>
                  </p>
                )}
              </section>
            </aside>
          </div>
        )}

        {tab === 'photos' && (
          <div id="panel-photos" role="tabpanel" aria-labelledby="tab-photos" className="animate-fade-in">
            {gallery.length ? (
              <div className="stagger grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {gallery.map((image, index) => (
                  <button
                    key={`${image.src}-${index}`}
                    type="button"
                    style={{ ['--i' as string]: index }}
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View photo: ${image.alt}`}
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-sand"
                  >
                    <span className="img-zoom absolute inset-0">
                      <img src={image.src} alt={image.alt} loading="lazy" className="h-full w-full object-cover" />
                    </span>
                    {index === 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-surface-container-lowest/95 px-2 py-0.5 text-[11px] font-medium">Cover</span>
                    )}
                  </button>
                ))}
                <Link
                  href={`/operator/attractions/${id}/edit`}
                  style={{ ['--i' as string]: gallery.length }}
                  className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-outline-variant text-[13px] font-medium text-on-surface-variant transition-colors hover:border-primary/50 hover:text-primary"
                >
                  <Icon name="add_photo_alternate" className="text-[24px]" />
                  Add photos
                </Link>
              </div>
            ) : (
              <div className={`${cardClass} px-6 py-14 text-center`}>
                <p className="text-[15px] font-medium">No photos yet</p>
                <p className="mt-1 text-[13px] text-on-surface-variant">Listings with 5+ photos get noticeably more bookings.</p>
                <Link href={`/operator/attractions/${id}/edit`} className={`${btnPrimary} mt-5`}>Upload photos</Link>
              </div>
            )}
          </div>
        )}

        {tab === 'reviews' && (
          <div id="panel-reviews" role="tabpanel" aria-labelledby="tab-reviews" className="grid gap-6 animate-fade-in lg:grid-cols-[280px_minmax(0,1fr)]">
            <section className={`${cardClass} h-fit p-5 sm:p-6`}>
              <p className="font-display text-[44px] font-medium leading-none tracking-tight">{current.rating?.toFixed(1) ?? '—'}</p>
              <div className="mt-2 flex text-secondary-container" aria-label={current.rating ? `${current.rating} out of 5 stars` : 'Not rated yet'}>
                {Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" filled={!!current.rating && i < Math.round(current.rating)} className="text-[18px]" />)}
              </div>
              <p className="mt-1 text-[13px] text-on-surface-variant">{reviewCount} verified reviews</p>
              {reviews.length > 0 && (
                <ul className="mt-5 space-y-2">
                  {ratingSplit.map((pct, i) => (
                    <li key={i} className="flex items-center gap-2 text-[12px] text-on-surface-variant">
                      <span className="tabular w-3">{5 - i}</span>
                      <Progress value={pct} delay={i * 80} className="flex-1" barClassName="bg-secondary-container" />
                      <span className="tabular w-8 text-right">{pct}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className={cardClass}>
              {reviews.length ? (
                <>
                  <ul className="divide-y divide-outline-variant/60">
                    {(showAllReviews ? reviews : reviews.slice(0, 2)).map((review) => (
                      <li key={review.id} className="p-5 sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sand text-[13px] font-semibold">
                              {review.author.split(' ').map((p) => p[0]).join('')}
                            </span>
                            <div>
                              <h3 className="text-[14px] font-medium">{review.author}</h3>
                              <p className="text-[12px] text-outline">Verified visitor</p>
                            </div>
                          </div>
                          <span className="flex text-secondary-container" aria-label={`${review.rating} out of 5 stars`}>
                            {Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" filled={i < review.rating} className="text-[15px]" />)}
                          </span>
                        </div>
                        <p className="mt-3 text-[15px] leading-relaxed text-on-surface-variant">“{review.text}”</p>
                        <button type="button" onClick={() => show('Replies go live with the reviews inbox — coming soon.', 'info')} className="mt-3 text-[13px] font-medium text-primary link-underline">
                          Reply publicly
                        </button>
                      </li>
                    ))}
                  </ul>
                  {reviewCount > 2 && (
                    <div className="border-t border-outline-variant/60 px-5 py-3 sm:px-6">
                      <button type="button" onClick={() => setShowAllReviews((s) => !s)} className="text-[13px] font-medium text-on-surface-variant transition-colors hover:text-on-surface">
                        {showAllReviews ? 'Show recent reviews' : `View all ${reviewCount} reviews`}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="px-6 py-14 text-center">
                  <p className="text-[15px] font-medium">No reviews yet</p>
                  <p className="mt-1 text-[13px] text-on-surface-variant">Reviews appear here once visitors share their experience.</p>
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Mobile action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-outline-variant/70 bg-background/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setTab('reviews')}
          aria-label="Show reviews"
          className={`${btnSecondary} h-11 w-11 px-0`}
        >
          <Icon name="reviews" className="text-[20px]" />
        </button>
        <Link href={`/operator/attractions/${id}/edit`} className={`${btnPrimary} h-11 flex-1`}>
          <Icon name="edit" className="text-[18px]" />
          Edit listing
        </Link>
      </div>

      {/* Lightbox */}
      {selectedImage !== null && gallery[selectedImage] && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/90 p-4 animate-fade-in" onClick={() => setSelectedImage(null)}>
          <button type="button" aria-label="Close photo" onClick={() => setSelectedImage(null)} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
            <Icon name="close" />
          </button>
          {gallery.length > 1 && (
            <>
              <button type="button" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); setSelectedImage((selectedImage - 1 + gallery.length) % gallery.length); }} className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                <Icon name="chevron_left" />
              </button>
              <button type="button" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); setSelectedImage((selectedImage + 1) % gallery.length); }} className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                <Icon name="chevron_right" />
              </button>
            </>
          )}
          <figure key={selectedImage} className="animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <img src={gallery[selectedImage].src} alt={gallery[selectedImage].alt} className="max-h-[80vh] max-w-full rounded-xl object-contain" />
            <figcaption className="mt-3 text-center text-[13px] text-white/70">
              {gallery[selectedImage].alt} · <span className="tabular">{selectedImage + 1}/{gallery.length}</span>
            </figcaption>
          </figure>
        </div>
      )}

      {/* Archive confirm */}
      {confirmArchive && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-fade-in" onMouseDown={() => setConfirmArchive(false)} />
          <section role="alertdialog" aria-modal="true" aria-labelledby="archive-title" className="relative w-full max-w-md rounded-2xl bg-surface-container-lowest p-6 shadow-lift animate-scale-in">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-clay/10 text-clay">
              <Icon name="inventory_2" className="text-[22px]" />
            </span>
            <h2 id="archive-title" className="mt-4 font-display text-[22px] font-medium tracking-tight">Archive {current.name}?</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-on-surface-variant">
              The listing is hidden from visitors and stops taking new bookings. Existing bookings stay valid, and you can restore it any time.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" autoFocus onClick={() => setConfirmArchive(false)} className={btnSecondary}>Cancel</button>
              <button
                type="button"
                onClick={() => {
                  setConfirmArchive(false);
                  setStatus('Paused', `${current.name} archived — hidden from visitors.`);
                }}
                className="press inline-flex items-center justify-center rounded-xl bg-clay px-4 py-2.5 text-[14px] font-medium text-white transition-opacity hover:opacity-90"
              >
                Archive listing
              </button>
            </div>
          </section>
        </div>
      )}

      <Toast toast={toast} onDismiss={dismiss} lifted />
    </PortalShell>
  );
}
