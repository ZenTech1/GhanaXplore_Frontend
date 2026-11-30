'use client';

import Link from 'next/link';
import { type ChangeEvent, type DragEvent, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PortalShell, PageHeading } from '@/components/portal/PortalShell';
import { CountUp } from '@/components/ui/CountUp';
import {
  type Attraction,
  type AttractionCategory,
  type AttractionStatus,
  initialAttractions,
} from './operatorAttractionData';
import { getAttractionsWithEdits } from './operatorAttractionStorage';
import { getAccessToken } from '@/lib/auth/session';
import { getApiErrorMessage } from '@/lib/api/client';
import { operatorApi, type OperatorAttraction } from '@/lib/api/operator';
import {
  Icon,
  Pill,
  Sparkline,
  Toast,
  attractionStatusLabel,
  attractionStatusTone,
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  useDismiss,
  useToast,
} from './operatorAttractionsUi';

type StatusFilter = 'All' | AttractionStatus;
type CategoryFilter = AttractionCategory | 'All Categories';
type View = 'grid' | 'list';

const STATUS_FILTERS: StatusFilter[] = ['All', 'Live', 'Pending', 'Draft', 'Paused'];
const CATEGORIES: AttractionCategory[] = ['Nature', 'Culture', 'History'];
const TIER_SLOTS = 5;

const REGIONS = [
  'Greater Accra Region', 'Central Region', 'Western Region', 'Eastern Region', 'Ashanti Region',
  'Volta Region', 'Oti Region', 'Northern Region', 'Savannah Region', 'Upper East Region',
  'Upper West Region', 'Bono Region', 'Bono East Region', 'Ahafo Region', 'Western North Region', 'North East Region',
];

const categoryIcon: Record<AttractionCategory, string> = {
  Nature: 'forest',
  Culture: 'theater_comedy',
  History: 'account_balance',
};

/** Turn the stored SVG path into sample values for the shared sparkline. */
function sparkFromPath(path?: string) {
  if (!path) return [];
  const nums = path.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
  const ys: number[] = [];
  for (let i = 1; i < nums.length; i += 2) ys.push(20 - nums[i]);
  return ys;
}

function formatBookings(bookings: number | null) {
  if (bookings === null) return '—';
  return bookings >= 1000 ? `${(bookings / 1000).toFixed(1)}k` : String(bookings);
}

function mapApiAttraction(item: OperatorAttraction): Attraction {
  const category: AttractionCategory =
    item.category === 'Culture' || item.category === 'History' ? item.category : 'Nature';
  let status: AttractionStatus = 'Draft';
  if (item.approval_status === 'pending' || item.status === 'pending_approval') status = 'Pending';
  else if (item.approval_status === 'declined') status = 'Draft';
  else if (item.status === 'inactive' || !item.is_available) status = 'Paused';
  else if (item.approval_status === 'approved' && item.status === 'active') status = 'Live';

  return {
    id: item.id,
    name: item.name,
    category,
    location: item.location || `${item.district ? `${item.district}, ` : ''}${item.region}`,
    region: item.region,
    status,
    bookings: null,
    rating: null,
    trend: null,
    image: item.images?.[0],
    imageAlt: item.short_description || item.name,
    description: item.description,
    entryFee: item.entry_fee_ghs ?? 0,
    amenities: item.amenities,
  };
}

function Thumb({ attraction }: { attraction: Attraction }) {
  return attraction.image ? (
    <img src={attraction.image} alt={attraction.imageAlt} loading="lazy" className="h-full w-full object-cover" />
  ) : (
    <div className="grain flex h-full w-full items-center justify-center bg-sand text-primary/50">
      <Icon name={categoryIcon[attraction.category]} className="text-[40px]" />
    </div>
  );
}

interface FormErrors {
  name?: string;
  town?: string;
}

/* ------------------------------------------------------------------ */
/*  Card overflow menu                                                 */
/* ------------------------------------------------------------------ */

function CardMenu({
  attraction,
  open,
  onToggle,
  onClose,
  onToggleListing,
  onDelete,
  onDark = false,
}: {
  attraction: Attraction;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onToggleListing: () => void;
  onDelete: () => void;
  onDark?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, onClose);
  const needsReview = attraction.status === 'Pending' || attraction.status === 'Draft';
  const item = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14px] text-on-surface transition-colors hover:bg-surface-container-low';
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`More actions for ${attraction.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onToggle}
        className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
          onDark
            ? 'bg-ink/45 text-white backdrop-blur-md hover:bg-ink/70'
            : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
        }`}
      >
        <Icon name="more_horiz" className="text-[20px]" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1.5 w-52 rounded-xl border border-outline-variant/70 bg-surface-container-lowest p-1.5 shadow-lift animate-slide-down">
          <Link role="menuitem" href={`/operator/attractions/${attraction.id}`} className={item}>
            <Icon name="visibility" className="text-[18px] text-on-surface-variant" />
            {needsReview ? 'Preview listing' : 'View performance'}
          </Link>
          <Link role="menuitem" href={`/operator/attractions/${attraction.id}/edit`} className={item}>
            <Icon name="edit" className="text-[18px] text-on-surface-variant" />
            Edit details
          </Link>
          {!needsReview && (
            <button role="menuitem" type="button" onClick={onToggleListing} className={item}>
              <Icon name={attraction.status === 'Live' ? 'pause_circle' : 'play_circle'} className="text-[18px] text-on-surface-variant" />
              {attraction.status === 'Live' ? 'Pause bookings' : 'Resume bookings'}
            </button>
          )}
          {needsReview && (
            <>
              <div className="my-1 h-px bg-outline-variant/60" />
              <button role="menuitem" type="button" onClick={onDelete} className={`${item} text-error hover:bg-error/5`}>
                <Icon name="delete" className="text-[18px]" />
                Delete draft
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function OperatorAttractions() {
  const [attractions, setAttractions] = useState<Attraction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All Categories');
  const [view, setView] = useState<View>('grid');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deletingAttraction, setDeletingAttraction] = useState<Attraction | null>(null);
  const { toast, show, dismiss } = useToast();

  // Add-attraction form
  const [formName, setFormName] = useState('');
  const [formTown, setFormTown] = useState('');
  const [formRegion, setFormRegion] = useState('Central Region');
  const [formCategory, setFormCategory] = useState<AttractionCategory>('Nature');
  const [formDescription, setFormDescription] = useState('');
  const [formImage, setFormImage] = useState<{ src: string; name: string } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const nameInputRef = useRef<HTMLInputElement>(null);
  const closeMenu = useCallback(() => setMenuId(null), []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      setLoading(false);
      setLoadError('Sign in with an operator account to view your attractions.');
      return;
    }
    const controller = new AbortController();
    operatorApi.listMyAttractions(token, { page: 1, per_page: 100 }).then((response) => {
      setAttractions(response.items.map(mapApiAttraction));
      setLoadError('');
    }).catch((caught) => {
      setLoadError(getApiErrorMessage(caught, 'Unable to load your attractions.'));
    }).finally(() => setLoading(false));
    return () => controller.abort();
  }, [show]);

  useEffect(() => {
    if (!deletingAttraction) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDeletingAttraction(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [deletingAttraction]);

  const filteredAttractions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return attractions.filter((attraction) => {
      const matchesSearch = !query || `${attraction.name} ${attraction.location} ${attraction.category}`.toLowerCase().includes(query);
      const matchesStatus = statusFilter === 'All' || attraction.status === statusFilter;
      const matchesCategory = categoryFilter === 'All Categories' || attraction.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [attractions, categoryFilter, search, statusFilter]);

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = { All: attractions.length, Live: 0, Pending: 0, Draft: 0, Paused: 0 };
    attractions.forEach((a) => { c[a.status] += 1; });
    return c;
  }, [attractions]);

  const ratedAttractions = attractions.filter((a) => a.status === 'Live' && a.rating !== null);
  const averageRating = ratedAttractions.length
    ? ratedAttractions.reduce((sum, a) => sum + (a.rating ?? 0), 0) / ratedAttractions.length
    : 0;
  const totalBookings = attractions.reduce((sum, a) => sum + (a.bookings ?? 0), 0);
  const slotsLeft = Math.max(0, TIER_SLOTS - attractions.length);
  const filtersActive = search || statusFilter !== 'All' || categoryFilter !== 'All Categories';

  function clearFilters() {
    setSearch('');
    setStatusFilter('All');
    setCategoryFilter('All Categories');
  }

  function openCreateForm() {
    document.getElementById('add-attraction')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 450);
  }

  function resetForm() {
    setFormName('');
    setFormTown('');
    setFormRegion('Central Region');
    setFormCategory('Nature');
    setFormDescription('');
    setFormImage(null);
    setErrors({});
  }

  function acceptImage(file: File | undefined) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      show(`${file.name} isn’t a JPG, PNG or WebP image.`, 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      show(`${file.name} is over the 5 MB limit.`, 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setFormImage({ src: reader.result, name: file.name });
    };
    reader.onerror = () => show(`Couldn’t read ${file.name}.`, 'error');
    reader.readAsDataURL(file);
  }

  function onFileInput(event: ChangeEvent<HTMLInputElement>) {
    acceptImage(event.target.files?.[0]);
    event.target.value = '';
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    acceptImage(event.dataTransfer.files?.[0]);
  }

  function saveAttraction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = formName.trim();
    const town = formTown.trim();
    const nextErrors: FormErrors = {};
    if (name.length < 3) nextErrors.name = 'Give the attraction a name of at least 3 characters.';
    if (!town) nextErrors.town = 'Add the nearest town so visitors can find you.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      (nextErrors.name ? nameInputRef.current : document.getElementById('new-town'))?.focus();
      return;
    }

    const token = getAccessToken();
    if (!token) {
      show('Sign in with an operator account to create attractions.', 'error');
      return;
    }
    const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    operatorApi.createAttraction(token, {
      name,
      slug,
      region: formRegion,
      location: `${town}, ${formRegion}`,
      district: town,
      description: formDescription.trim() || `${name} is a destination in ${town}, ${formRegion}.`,
      category: formCategory,
      entry_fee_ghs: 0,
      is_available: true,
      images: formImage?.src ? [formImage.src] : [],
      amenities: [],
      activities: [],
    }).then((created) => {
      setAttractions((current) => [mapApiAttraction(created), ...current]);
      clearFilters();
      resetForm();
      show(`${name} created. It may require administrator approval before public listing.`);
      document.getElementById('attraction-listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch((caught) => show(getApiErrorMessage(caught, 'Unable to create the attraction.'), 'error'));
  }

  function toggleListing(attraction: Attraction) {
    const token = getAccessToken();
    if (!token) {
      show('Sign in to update this listing.', 'error');
      return;
    }
    const resume = attraction.status === 'Paused';
    operatorApi.updateAttraction(token, attraction.id, {
      status: resume ? 'active' : 'inactive',
      is_available: resume,
    }).then((updated) => {
      setAttractions((current) => current.map((item) => item.id === attraction.id ? mapApiAttraction(updated) : item));
      setMenuId(null);
      show(resume ? `${attraction.name} is active again.` : `${attraction.name} is paused — new bookings are off.`, resume ? 'success' : 'info');
    }).catch((caught) => show(getApiErrorMessage(caught, 'Unable to update the listing.'), 'error'));
  }

  function deleteListing() {
    if (!deletingAttraction) return;
    const token = getAccessToken();
    if (!token) {
      show('Sign in to delete this listing.', 'error');
      return;
    }
    operatorApi.deleteAttraction(token, deletingAttraction.id).then(() => {
      setAttractions((current) => current.filter((item) => item.id !== deletingAttraction.id));
      show(`${deletingAttraction.name} was deleted.`, 'info');
      setDeletingAttraction(null);
    }).catch((caught) => show(getApiErrorMessage(caught, 'Unable to delete the listing.'), 'error'));
  }

  function menuFor(attraction: Attraction, onDark = false) {
    return (
      <CardMenu
        attraction={attraction}
        open={menuId === attraction.id}
        onToggle={() => setMenuId((c) => (c === attraction.id ? null : attraction.id))}
        onClose={closeMenu}
        onToggleListing={() => toggleListing(attraction)}
        onDelete={() => {
          setMenuId(null);
          setDeletingAttraction(attraction);
        }}
        onDark={onDark}
      />
    );
  }

  function renderCard(attraction: Attraction, index: number) {
    const needsReview = attraction.status === 'Pending' || attraction.status === 'Draft';
    const spark = sparkFromPath(attraction.chartPath);
    const down = attraction.trend !== null && attraction.trend < 0;
    return (
      <article
        key={attraction.id}
        style={{ ['--i' as string]: index, zIndex: menuId === attraction.id ? 20 : undefined }}
        className={`${cardClass} card-lift group relative flex flex-col`}
      >
        <div className="relative aspect-[16/10]">
          <div className="img-zoom absolute inset-0 rounded-t-2xl bg-sand">
            <Link href={`/operator/attractions/${attraction.id}`} tabIndex={-1} aria-hidden="true" className="block h-full">
              <Thumb attraction={attraction} />
            </Link>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-ink/35 to-transparent" />
          </div>
          <div className="absolute left-3 top-3 flex items-center gap-1.5">
            <Pill tone={attractionStatusTone[attraction.status]} className="bg-surface-container-lowest/95 backdrop-blur-sm">
              {attractionStatusLabel(attraction.status)}
            </Pill>
          </div>
          <div className="absolute right-3 top-3">{menuFor(attraction, true)}</div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <p className="flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-[0.1em] text-outline">
            <Icon name={categoryIcon[attraction.category]} className="text-[15px]" />
            {attraction.category}
          </p>
          <h3 className="mt-1.5 font-display text-[20px] font-medium leading-tight tracking-tight">
            <Link href={`/operator/attractions/${attraction.id}`} className="transition-colors hover:text-primary">
              {attraction.name}
            </Link>
          </h3>
          <p className="mt-1 flex items-center gap-1 truncate text-[13px] text-on-surface-variant">
            <Icon name="location_on" className="text-[15px]" />
            {attraction.location}
          </p>

          <div className="mt-5 flex items-end justify-between gap-4 border-t border-outline-variant/60 pt-4">
            {needsReview ? (
              <p className="text-[13px] leading-snug text-on-surface-variant">
                {attraction.status === 'Pending'
                  ? 'GTA inspectors usually respond within 5 working days.'
                  : 'Finish the details and submit for verification.'}
              </p>
            ) : (
              <>
                <dl className="flex gap-6">
                  <div>
                    <dt className="text-[12px] text-outline">Bookings</dt>
                    <dd className="tabular mt-0.5 text-[17px] font-semibold">{formatBookings(attraction.bookings)}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-outline">Rating</dt>
                    <dd className="tabular mt-0.5 flex items-center gap-1 text-[17px] font-semibold">
                      {attraction.rating?.toFixed(1) ?? '—'}
                      {attraction.rating !== null && <Icon name="star" filled className="text-[15px] text-secondary-container" />}
                    </dd>
                  </div>
                </dl>
                {attraction.trend !== null && (
                  <div className="flex flex-col items-end">
                    <Sparkline points={spark} tone={down ? 'error' : 'primary'} className="h-7 w-20" />
                    <span className={`tabular mt-1 text-[12px] font-medium ${down ? 'text-error' : 'text-primary'}`}>
                      {attraction.trend > 0 ? '+' : ''}{attraction.trend}% this month
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-5 flex gap-2">
            <Link href={`/operator/attractions/${attraction.id}/edit`} className={`${needsReview ? btnPrimary : btnSecondary} flex-1`}>
              <Icon name={needsReview ? 'edit_note' : 'edit'} className="text-[18px]" />
              {needsReview ? 'Continue draft' : 'Edit listing'}
            </Link>
            {!needsReview && (
              <button
                type="button"
                onClick={() => toggleListing(attraction)}
                aria-label={`${attraction.status === 'Live' ? 'Pause' : 'Resume'} ${attraction.name}`}
                title={attraction.status === 'Live' ? 'Pause bookings' : 'Resume bookings'}
                className={`${btnSecondary} px-3`}
              >
                <Icon name={attraction.status === 'Live' ? 'pause' : 'play_arrow'} className="text-[18px]" />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  function renderRow(attraction: Attraction, index: number) {
    const down = attraction.trend !== null && attraction.trend < 0;
    return (
      <li
        key={attraction.id}
        style={{ ['--i' as string]: index, zIndex: menuId === attraction.id ? 20 : undefined }}
        className="group relative flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-surface-container-low sm:px-5"
      >
        <Link href={`/operator/attractions/${attraction.id}`} className="img-zoom h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sand sm:h-16 sm:w-20" tabIndex={-1} aria-hidden="true">
          <Thumb attraction={attraction} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={`/operator/attractions/${attraction.id}`} className="block truncate text-[15px] font-medium transition-colors hover:text-primary">
            {attraction.name}
          </Link>
          <p className="truncate text-[13px] text-on-surface-variant">{attraction.category} · {attraction.location}</p>
          <div className="mt-1.5 sm:hidden">
            <Pill tone={attractionStatusTone[attraction.status]}>{attractionStatusLabel(attraction.status)}</Pill>
          </div>
        </div>
        <div className="hidden w-32 sm:block">
          <Pill tone={attractionStatusTone[attraction.status]}>{attractionStatusLabel(attraction.status)}</Pill>
        </div>
        <div className="tabular hidden w-20 text-right text-[14px] font-medium md:block">{formatBookings(attraction.bookings)}</div>
        <div className="tabular hidden w-16 text-right text-[14px] md:block">
          {attraction.rating !== null ? (
            <span className="inline-flex items-center gap-1">{attraction.rating.toFixed(1)}<Icon name="star" filled className="text-[14px] text-secondary-container" /></span>
          ) : '—'}
        </div>
        <div className={`tabular hidden w-16 text-right text-[13px] font-medium lg:block ${down ? 'text-error' : 'text-primary'}`}>
          {attraction.trend === null ? <span className="text-outline">—</span> : `${attraction.trend > 0 ? '+' : ''}${attraction.trend}%`}
        </div>
        <div className="shrink-0">{menuFor(attraction)}</div>
      </li>
    );
  }

  return (
    <PortalShell portal="operator" breadcrumbs={[{ label: 'Attractions' }]}>
      <PageHeading
        eyebrow="Portfolio"
        title="Your attractions"
        description="Everything visitors see on GhanaXplore — photos, hours and prices — plus how each listing is performing this month."
        actions={
          <button type="button" onClick={openCreateForm} className={`${btnPrimary} group`}>
            <Icon name="add" className="text-[18px] transition-transform duration-300 group-hover:rotate-90" />
            New attraction
          </button>
        }
      />

      {/* Summary strip */}
      <section aria-label="Portfolio summary" className="stagger mb-8 grid grid-cols-2 gap-y-5 border-y border-outline-variant/70 py-5 md:grid-cols-4">
        {[
          { label: 'Listings', node: <CountUp value={attractions.length} />, meta: `${counts.Live} live` },
          { label: 'Bookings to date', node: <CountUp value={totalBookings} />, meta: 'across live listings' },
          { label: 'Average rating', node: <CountUp value={averageRating} decimals={1} />, meta: `${ratedAttractions.length} rated listings` },
          { label: 'Basic tier slots', node: <span className="tabular">{slotsLeft}</span>, meta: `of ${TIER_SLOTS} remaining` },
        ].map((stat, i) => (
          <div key={stat.label} style={{ ['--i' as string]: i }} className={`px-1 md:px-6 ${i % 2 === 1 ? 'border-l border-outline-variant/70 pl-5' : ''} ${i === 2 ? 'md:border-l md:border-outline-variant/70' : ''} md:first:pl-0`}>
            <p className="text-[13px] text-on-surface-variant">{stat.label}</p>
            <p className="mt-1 font-display text-[28px] font-medium leading-none tracking-tight">{stat.node}</p>
            <p className="mt-1.5 text-[12px] text-outline">{stat.meta}</p>
          </div>
        ))}
      </section>

      {/* Toolbar */}
      <section id="attraction-listings" aria-label="Search and filter attractions" className="mb-5 scroll-mt-24 flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block lg:w-72">
          <span className="sr-only">Search attractions</span>
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, town or region"
            className={`${inputClass} py-2.5 pl-11 text-[14px]`}
          />
        </label>

        <div className="-mx-4 overflow-x-auto px-4 hide-scrollbar sm:mx-0 sm:px-0">
          <div role="radiogroup" aria-label="Filter by status" className="inline-flex rounded-xl bg-surface-container p-1">
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setStatusFilter(status)}
                  className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-300 ${
                    active ? 'bg-surface-container-lowest text-on-surface shadow-soft' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {status === 'Pending' ? 'In review' : status}
                  <span className={`tabular text-[11px] ${active ? 'text-primary' : 'text-outline'}`}>{counts[status]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 lg:ml-auto">
          <label className="relative flex-1 lg:flex-none">
            <span className="sr-only">Category</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
              className={`${inputClass} appearance-none py-2.5 pr-9 text-[14px] lg:w-44`}
            >
              <option value="All Categories">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
          </label>
          <div role="radiogroup" aria-label="Layout" className="inline-flex shrink-0 rounded-xl border border-outline-variant bg-surface-container-lowest p-1">
            {(['grid', 'list'] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={view === v}
                aria-label={v === 'grid' ? 'Grid view' : 'List view'}
                onClick={() => setView(v)}
                className={`flex h-8 w-9 items-center justify-center rounded-lg transition-colors ${view === v ? 'bg-ink text-white' : 'text-on-surface-variant hover:text-on-surface'}`}
              >
                <Icon name={v === 'grid' ? 'grid_view' : 'view_agenda'} className="text-[18px]" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {filtersActive && (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-[13px] text-on-surface-variant animate-fade-in">
          Showing <span className="tabular font-medium text-on-surface">{filteredAttractions.length}</span> of {attractions.length}
          <button type="button" onClick={clearFilters} className="link-underline font-medium text-primary">Clear filters</button>
        </p>
      )}

      {/* Listings */}
      <section aria-label="Attraction listings">
        {loading ? (
          <div className={`${cardClass} flex flex-col items-center px-6 py-16 text-center`}>
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="mt-4 text-[14px] text-on-surface-variant">Loading your attractions…</p>
          </div>
        ) : loadError ? (
          <div role="alert" className={`${cardClass} flex flex-col items-center px-6 py-16 text-center`}>
            <Icon name="error" className="text-4xl text-error" />
            <h2 className="mt-4 font-display text-[22px] font-medium">Unable to load attractions</h2>
            <p className="mt-2 text-[14px] text-on-surface-variant">{loadError}</p>
          </div>
        ) : filteredAttractions.length === 0 ? (
          <div className={`${cardClass} flex flex-col items-center px-6 py-16 text-center animate-fade-in`}>
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sand text-primary">
              <Icon name="travel_explore" className="text-[28px]" />
            </span>
            <h2 className="mt-5 font-display text-[22px] font-medium tracking-tight">Nothing matches that search</h2>
            <p className="mt-2 max-w-sm text-[14px] text-on-surface-variant">
              Try a town like “Cape Coast” or “Wli”, or clear the filters to see your whole portfolio.
            </p>
            <div className="mt-6 flex gap-2">
              <button type="button" onClick={clearFilters} className={btnSecondary}>Clear filters</button>
              <button type="button" onClick={openCreateForm} className={btnPrimary}>New attraction</button>
            </div>
          </div>
        ) : view === 'grid' ? (
          <div key={`grid-${statusFilter}-${categoryFilter}`} className="stagger grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredAttractions.map(renderCard)}
          </div>
        ) : (
          <div className={cardClass}>
            <div className="hidden items-center gap-4 border-b border-outline-variant/60 px-5 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-on-surface-variant sm:flex">
              <span className="w-20" />
              <span className="flex-1">Attraction</span>
              <span className="w-32">Status</span>
              <span className="hidden w-20 text-right md:block">Bookings</span>
              <span className="hidden w-16 text-right md:block">Rating</span>
              <span className="hidden w-16 text-right lg:block">Trend</span>
              <span className="w-9" />
            </div>
            <ul key={`list-${statusFilter}-${categoryFilter}`} className="stagger divide-y divide-outline-variant/50">
              {filteredAttractions.map(renderRow)}
            </ul>
          </div>
        )}
      </section>

      {/* Add attraction */}
      <section id="add-attraction" aria-labelledby="add-attraction-heading" className="mt-14 scroll-mt-24">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-3 text-primary">New listing</p>
            <h2 id="add-attraction-heading" className="font-display text-[26px] font-medium leading-tight tracking-tight sm:text-[30px]">
              Add an attraction
            </h2>
            <p className="mt-1.5 max-w-xl text-[14px] text-on-surface-variant">
              Start with the basics — it saves as a draft, and you can add hours, prices and a full gallery before submitting for GTA review.
            </p>
          </div>
          <p className="text-[13px] text-on-surface-variant">
            <span className="tabular font-medium text-on-surface">{slotsLeft}</span> of {TIER_SLOTS} Basic tier slots left
          </p>
        </div>

        <form onSubmit={saveAttraction} noValidate className={`${cardClass} overflow-hidden`}>
          {/* Basics */}
          <div className="grid gap-6 border-b border-outline-variant/60 p-5 sm:p-7 lg:grid-cols-[220px_1fr] lg:gap-10">
            <div>
              <h3 className="text-[15px] font-semibold">The basics</h3>
              <p className="mt-1 text-[13px] text-on-surface-variant">How the listing appears in search.</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="new-name" className="mb-1.5 block text-[13px] font-medium">Attraction name</label>
                <input
                  id="new-name"
                  ref={nameInputRef}
                  maxLength={100}
                  value={formName}
                  onChange={(e) => { setFormName(e.target.value); if (errors.name) setErrors((c) => ({ ...c, name: undefined })); }}
                  placeholder="e.g. Boti Falls & Umbrella Rock"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'new-name-error' : undefined}
                  className={`${inputClass} ${errors.name ? 'border-error focus:border-error focus:ring-error/10' : ''}`}
                />
                {errors.name && <p id="new-name-error" className="mt-1.5 flex items-center gap-1 text-[13px] text-error animate-slide-down"><Icon name="error" className="text-[16px]" />{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="new-town" className="mb-1.5 block text-[13px] font-medium">Nearest town</label>
                <input
                  id="new-town"
                  maxLength={60}
                  value={formTown}
                  onChange={(e) => { setFormTown(e.target.value); if (errors.town) setErrors((c) => ({ ...c, town: undefined })); }}
                  placeholder="e.g. Huhunya"
                  aria-invalid={!!errors.town}
                  aria-describedby={errors.town ? 'new-town-error' : undefined}
                  className={`${inputClass} ${errors.town ? 'border-error focus:border-error focus:ring-error/10' : ''}`}
                />
                {errors.town && <p id="new-town-error" className="mt-1.5 flex items-center gap-1 text-[13px] text-error animate-slide-down"><Icon name="error" className="text-[16px]" />{errors.town}</p>}
              </div>
              <div>
                <label htmlFor="new-region" className="mb-1.5 block text-[13px] font-medium">Region</label>
                <div className="relative">
                  <select id="new-region" value={formRegion} onChange={(e) => setFormRegion(e.target.value)} className={`${inputClass} appearance-none pr-10`}>
                    {REGIONS.map((r) => <option key={r}>{r}</option>)}
                  </select>
                  <Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-outline" />
                </div>
              </div>
              <fieldset className="sm:col-span-2">
                <legend className="mb-1.5 block text-[13px] font-medium">Category</legend>
                <div className="grid grid-cols-3 gap-2">
                  {CATEGORIES.map((c) => {
                    const active = formCategory === c;
                    return (
                      <label
                        key={c}
                        className={`press flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-2 py-3 text-[13px] font-medium transition-all duration-300 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/15 sm:flex-row sm:justify-center sm:gap-2 ${
                          active ? 'border-primary bg-primary/[0.06] text-primary' : 'border-outline-variant text-on-surface-variant hover:border-on-surface/30'
                        }`}
                      >
                        <input type="radio" name="new-category" value={c} checked={active} onChange={() => setFormCategory(c)} className="sr-only" />
                        <Icon name={categoryIcon[c]} filled={active} className="text-[20px]" />
                        {c}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <div className="sm:col-span-2">
                <label htmlFor="new-description" className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium">
                  Short description <span className="font-normal text-outline">Optional · {formDescription.length}/280</span>
                </label>
                <textarea
                  id="new-description"
                  rows={3}
                  maxLength={280}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Two cascades in the Yilo Krobo hills, a 20-minute forest walk to Umbrella Rock, and a palm-wine stop on the way down."
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>
          </div>

          {/* Cover image */}
          <div className="grid gap-6 border-b border-outline-variant/60 p-5 sm:p-7 lg:grid-cols-[220px_1fr] lg:gap-10">
            <div>
              <h3 className="text-[15px] font-semibold">Cover photo</h3>
              <p className="mt-1 text-[13px] text-on-surface-variant">Landscape works best. You can add more photos later.</p>
            </div>
            {formImage ? (
              <div className="group relative overflow-hidden rounded-2xl border border-outline-variant/70 animate-scale-in">
                <img src={formImage.src} alt="Selected cover preview" className="aspect-[16/7] w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-ink/70 to-transparent p-4 text-white">
                  <span className="truncate text-[13px]">{formImage.name}</span>
                  <button type="button" onClick={() => setFormImage(null)} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-3 py-1.5 text-[13px] font-medium backdrop-blur-md transition-colors hover:bg-white/25">
                    <Icon name="delete" className="text-[16px]" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-300 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/15 ${
                  dragging ? 'scale-[1.01] border-primary bg-primary/[0.05]' : 'border-outline-variant bg-surface-container-low/60 hover:border-primary/50 hover:bg-primary/[0.03]'
                }`}
              >
                <span className={`flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-lowest text-primary shadow-soft transition-transform duration-500 ease-out-expo ${dragging ? '-translate-y-1 scale-110' : 'group-hover:-translate-y-0.5'}`}>
                  <Icon name="add_photo_alternate" className="text-[24px]" />
                </span>
                <span className="mt-3 text-[14px] font-medium">
                  {dragging ? 'Drop to upload' : <>Drag a photo here, or <span className="text-primary underline decoration-primary/30 underline-offset-4">browse</span></>}
                </span>
                <span className="mt-1 text-[12px] text-outline">JPG, PNG or WebP · up to 5 MB</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFileInput} className="sr-only" />
              </label>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 bg-surface-container-low/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p className="flex items-center gap-1.5 text-[13px] text-on-surface-variant">
              <Icon name="lock" className="text-[16px]" />
              Drafts are only visible to you until GTA approves them.
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={resetForm} className={`${btnSecondary} flex-1 sm:flex-none`}>Reset</button>
              <button type="submit" className={`${btnPrimary} flex-1 sm:flex-none`}>
                <Icon name="save" className="text-[18px]" />
                Save as draft
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Mobile quick-add */}
      <button
        type="button"
        aria-label="Add attraction"
        onClick={openCreateForm}
        className="press fixed bottom-6 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container shadow-lift md:hidden"
      >
        <Icon name="add_location_alt" className="text-[26px]" />
      </button>

      {deletingAttraction && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center" role="presentation">
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px] animate-fade-in" onMouseDown={() => setDeletingAttraction(null)} />
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-attraction-title"
            aria-describedby="delete-attraction-desc"
            className="relative w-full max-w-md rounded-2xl bg-surface-container-lowest p-6 shadow-lift animate-scale-in"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-error/10 text-error">
              <Icon name="delete" className="text-[22px]" />
            </span>
            <h2 id="delete-attraction-title" className="mt-4 font-display text-[22px] font-medium tracking-tight">Delete this draft?</h2>
            <p id="delete-attraction-desc" className="mt-2 text-[14px] leading-relaxed text-on-surface-variant">
              <span className="font-medium text-on-surface">{deletingAttraction.name}</span> and any photos you’ve added will be removed. This can’t be undone.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" autoFocus onClick={() => setDeletingAttraction(null)} className={btnSecondary}>Keep draft</button>
              <button type="button" onClick={deleteListing} className="press inline-flex items-center justify-center gap-2 rounded-xl bg-error px-4 py-2.5 text-[14px] font-medium text-on-error transition-opacity hover:opacity-90">
                Delete draft
              </button>
            </div>
          </section>
        </div>
      )}

      <Toast toast={toast} onDismiss={dismiss} lifted={false} />
    </PortalShell>
  );
}
