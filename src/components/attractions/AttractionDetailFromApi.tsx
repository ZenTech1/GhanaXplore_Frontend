'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { attractionsApi, type ApiAttraction } from '@/lib/api/attractions';
import { bookingsApi, paymentsApi } from '@/lib/api/bookings';
import { favoritesApi } from '@/lib/api/favorites';
import { getApiErrorMessage } from '@/lib/api/client';
import { reviewsApi, type ApiReview } from '@/lib/api/reviews';
import { getAccessToken } from '@/lib/auth/session';
import { useLocaleHref } from '@/components/home/useLocaleHref';

const SAVED_KEY = 'ghx:saved-attractions';

async function getAttractionByRouteId(id: string, signal?: AbortSignal): Promise<ApiAttraction> {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return attractionsApi.getById(id, undefined, signal);
  }

  const search = id.replace(/-/g, ' ');
  const response = await attractionsApi.list({ search, per_page: 100 }, signal);
  const attraction = response.items.find((item) => item.slug === id);
  if (!attraction) throw new Error('This attraction is not available in the backend listings.');
  return attraction;
}

export function AttractionDetailFromApi({ id }: { id: string }) {
  const router = useRouter();
  const href = useLocaleHref();
  const [attraction, setAttraction] = useState<ApiAttraction | null>(null);
  const [reviews, setReviews] = useState<ApiReview[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteId, setFavoriteId] = useState<string | null>(null);
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const [date, setDate] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const load = async () => {
      try {
        const record = await getAttractionByRouteId(id, controller.signal);
        if (controller.signal.aborted) return;
        setAttraction(record);
        try {
          const reviewResponse = await reviewsApi.listForAttraction(record.id, controller.signal);
          if (!controller.signal.aborted) setReviews(reviewResponse.items);
        } catch (requestError) {
          if (!controller.signal.aborted) {
            setReviewError(getApiErrorMessage(requestError, 'Traveller reviews could not be fetched.'));
          }
        }
      } catch (requestError) {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load this attraction.'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!attraction) return;
    const token = getAccessToken();
    if (token) {
      favoritesApi.list(token).then((response) => {
        const favorite = response.items.find((item) => item.attraction_id === attraction.id);
        setFavoriteId(favorite?.id ?? null);
        setIsFavorite(!!favorite);
      }).catch((requestError: unknown) => {
        setFavoriteError(getApiErrorMessage(requestError, 'Could not load saved places.'));
      });
      return;
    }

    try {
      const saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) || '{}') as Record<string, boolean>;
      setIsFavorite(!!saved[attraction.id] || !!saved[id]);
    } catch (requestError) {
      setFavoriteError(getApiErrorMessage(requestError, 'Could not read saved places on this device.'));
    }
  }, [attraction, id]);

  const rating = useMemo(() => {
    if (!reviews.length) return null;
    return reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  }, [reviews]);

  const toggleFavorite = async () => {
    const token = getAccessToken();
    const next = !isFavorite;
    setFavoriteBusy(true);
    setFavoriteError(null);
    try {
      if (token) {
        if (next) {
          if (!attraction) throw new Error('Attraction details are still loading.');
          const favorite = await favoritesApi.add(attraction.id, token);
          setFavoriteId(favorite.id);
        } else {
          if (!favoriteId) throw new Error('Saved place could not be found. Refresh and try again.');
          await favoritesApi.remove(favoriteId, token);
          setFavoriteId(null);
        }
      } else {
        const saved = JSON.parse(window.localStorage.getItem(SAVED_KEY) || '{}') as Record<string, boolean>;
        saved[attraction?.id ?? id] = next;
        window.localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
      }
      setIsFavorite(next);
      setNotice(next ? 'Saved to your trip list.' : 'Removed from your trip list.');
    } catch (requestError) {
      setFavoriteError(getApiErrorMessage(requestError, 'Could not update saved places.'));
    } finally {
      setFavoriteBusy(false);
    }
  };

  const bookAttraction = async (event: React.FormEvent) => {
    event.preventDefault();
    const token = getAccessToken();
    if (!token) {
      setNotice('Sign in to reserve this attraction.');
      return;
    }
    if (!attraction || !date) {
      setError('Choose a visit date before continuing.');
      return;
    }
    if (attraction.entry_fee_ghs === null) {
      setError('This attraction does not have a price configured yet, so a reservation cannot be submitted.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setNotice(null);
    let bookingCreated = false;
    try {
      const booking = await bookingsApi.create({
        attraction_id: attraction.id,
        visit_date: date,
        party_size: partySize,
      }, token);
      bookingCreated = true;

      if ((attraction.entry_fee_ghs ?? 0) <= 0) {
        setNotice('Your visit reservation was created.');
        router.push(href('/bookings'));
        return;
      }

      const callbackUrl = new URL(href('/bookings'), window.location.origin);
      callbackUrl.searchParams.set('payment_return', '1');
      callbackUrl.searchParams.set('booking_id', booking.id);
      const payment = await paymentsApi.initiate(booking.id, callbackUrl.toString(), token);
      window.location.assign(payment.authorization_url);
    } catch (requestError) {
      const message = getApiErrorMessage(requestError, 'Please try again.');
      setError(bookingCreated
        ? `Your reservation was saved, but checkout could not start: ${message} You can retry payment from My Bookings.`
        : `Could not complete the reservation: ${message}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto min-h-[50vh] max-w-7xl px-container-padding-mobile py-12 md:px-10 lg:px-container-padding-desktop">
        <div className="skeleton h-72 rounded-3xl" aria-label="Loading attraction" aria-busy="true" />
      </main>
    );
  }

  if (error && !attraction) {
    return (
      <main className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <p role="alert" className="text-[15px] text-error">{error}</p>
        <Link href={href('/attractions')} className="mt-5 rounded-full bg-ink px-5 py-3 text-[14px] font-medium text-white">
          Back to attractions
        </Link>
      </main>
    );
  }
  if (!attraction) return null;

  const entryFee = attraction.entry_fee_ghs ?? 0;
  const hasEntryFee = attraction.entry_fee_ghs !== null;
  const image = attraction.images[0];
  const location = [attraction.location, attraction.district, attraction.region].filter(Boolean).join(', ');
  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="bg-background text-on-surface">
      <section className="mx-auto grid max-w-7xl gap-8 px-container-padding-mobile py-8 md:px-10 md:py-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12 lg:px-container-padding-desktop">
        <div className="min-w-0">
          <Link href={href('/attractions')} className="inline-flex items-center gap-1 text-[13px] font-medium text-on-surface-variant hover:text-primary">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            All attractions
          </Link>
          <div className="mt-5 overflow-hidden rounded-3xl bg-surface-container">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt={attraction.name} className="h-[280px] w-full object-cover sm:h-[420px]" />
            ) : (
              <div className="flex h-[280px] items-center justify-center bg-[radial-gradient(ellipse_at_50%_30%,rgba(126,182,134,.24),transparent_65%),linear-gradient(140deg,#18251b,#283a2b)] text-white/65 sm:h-[420px]" aria-hidden="true">
                <span className="material-symbols-outlined text-[64px]">landscape</span>
              </div>
            )}
          </div>

          <div className="mt-7 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow text-primary">{attraction.category} · {attraction.region}</p>
              <h1 className="mt-3 font-display text-[36px] font-medium leading-tight tracking-tight sm:text-[48px]">{attraction.name}</h1>
              <p className="mt-2 text-[14px] text-on-surface-variant">{location || attraction.region}</p>
              {rating !== null && <p className="mt-3 text-[14px] text-on-surface-variant">★ {rating.toFixed(1)} from {reviews.length} reviews</p>}
            </div>
            <button
              type="button"
              onClick={toggleFavorite}
              disabled={favoriteBusy}
              aria-pressed={isFavorite}
              className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-[14px] font-medium text-on-surface transition-colors hover:border-primary/40 disabled:cursor-wait disabled:opacity-70"
            >
              <span className="material-symbols-outlined text-[20px] text-sunset" style={isFavorite ? { fontVariationSettings: "'FILL' 1" } : undefined} aria-hidden="true">favorite</span>
              {isFavorite ? 'Saved' : 'Save place'}
            </button>
          </div>
          {favoriteError && <p role="alert" className="mt-3 text-[13px] text-error">{favoriteError}</p>}

          <section className="mt-8 border-t border-outline-variant/70 pt-7">
            <h2 className="font-display text-[26px] font-medium tracking-tight">About this place</h2>
            <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-on-surface-variant">{attraction.description}</p>
            {attraction.opening_hours && (
              <p className="mt-4 text-[14px]"><span className="font-semibold">Opening hours:</span> {attraction.opening_hours}</p>
            )}
          </section>

          {(attraction.amenities.length > 0 || attraction.includes.length > 0) && (
            <section className="mt-8 border-t border-outline-variant/70 pt-7">
              <h2 className="font-display text-[26px] font-medium tracking-tight">What’s available</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {[...new Set([...attraction.amenities, ...attraction.includes])].map((item) => (
                  <span key={item} className="rounded-full bg-surface-container-low px-3.5 py-2 text-[13px] text-on-surface-variant">{item}</span>
                ))}
              </div>
            </section>
          )}

          {reviews.length > 0 && (
            <section className="mt-8 border-t border-outline-variant/70 pt-7">
              <h2 className="font-display text-[26px] font-medium tracking-tight">Traveller reviews</h2>
              <ul className="mt-4 space-y-4">
                {reviews.slice(0, 5).map((review) => (
                  <li key={review.id} className="rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-4">
                    <p className="font-medium">★ {review.rating} / 5</p>
                    {review.comment && <p className="mt-2 text-[14px] leading-relaxed text-on-surface-variant">{review.comment}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {reviewError && <p role="alert" className="mt-5 text-[13px] text-error">{reviewError}</p>}
        </div>

        <aside className="h-fit rounded-3xl border border-outline-variant/70 bg-surface-container-lowest p-5 shadow-soft lg:sticky lg:top-24">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-outline">Plan your visit</p>
          <p className="mt-2 font-display text-[28px] font-medium">
          {!hasEntryFee ? 'Price unavailable' : entryFee > 0 ? `₵${entryFee}` : 'Free'}
            {entryFee > 0 && <span className="ml-1 text-[14px] font-normal text-on-surface-variant">per guest</span>}
          </p>
          <form onSubmit={bookAttraction} className="mt-5 space-y-4">
            <label className="block text-[13px] font-medium text-on-surface">
              Visit date
              <input
                type="date"
                required
                min={today}
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-2 h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-[14px] text-on-surface"
              />
            </label>
            <label className="block text-[13px] font-medium text-on-surface">
              Guests
              <input
                type="number"
                min={1}
                max={15}
                required
                value={partySize}
                onChange={(event) => setPartySize(Math.max(1, Math.min(15, Number(event.target.value))))}
                className="mt-2 h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-[14px] text-on-surface"
              />
            </label>
            <p className="text-[12px] leading-relaxed text-on-surface-variant">
              The backend confirms the final booking amount. Paid bookings continue to secure Paystack checkout.
            </p>
            {!attraction.is_available && (
              <p className="text-[13px] text-sunset">This attraction is not accepting reservations right now.</p>
            )}
            {!hasEntryFee && (
              <p className="text-[13px] text-sunset">The operator has not configured a booking price yet.</p>
            )}
            <button
              type="submit"
              disabled={submitting || !attraction.is_available || !hasEntryFee}
              className="press flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />}
              {submitting ? 'Reserving…' : !hasEntryFee ? 'Booking unavailable' : entryFee > 0 ? 'Reserve & pay securely' : 'Reserve your visit'}
            </button>
            {!getAccessToken() && (
              <p className="text-center text-[13px] text-on-surface-variant">
                You’ll need to{' '}
                <Link href={href('/login')} className="font-medium text-primary underline underline-offset-2">sign in</Link>
                {' '}to book.
              </p>
            )}
            {error && <p role="alert" className="text-[13px] text-error">{error}</p>}
            {notice && <p role="status" className="text-[13px] text-primary">{notice}</p>}
          </form>
        </aside>
      </section>
    </main>
  );
}
