'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { attractionsApi, type ApiAttraction, type Pagination } from '@/lib/api/attractions';
import { favoritesApi } from '@/lib/api/favorites';
import { getApiErrorMessage } from '@/lib/api/client';
import { getAccessToken } from '@/lib/auth/session';

export interface AttractionItem {
  id: string;
  name: string;
  region: string;
  score: number;
  readinessPct: number;
  rating: number;
  category: string;
  tags: string[];
  description: string;
  price: string;
  priceValue: number;
  priceKnown?: boolean;
  priceUnit: string;
  image: string | null;
  isAvailable?: boolean;
  badge?: {
    text: string;
    icon: string;
    type: 'must-visit' | 'eco';
  };
  alt: string;
}

const SAMPLE_ATTRACTIONS: AttractionItem[] = [
  {
    id: 'cape-coast-castle',
    name: 'Cape Coast Castle',
    region: 'Central Region',
    score: 9.2,
    readinessPct: 98,
    rating: 4.9,
    category: 'Heritage Sites',
    tags: ['Heritage', 'Museum', 'Coastal'],
    description:
      "A UNESCO World Heritage site standing as a powerful memorial to the transatlantic slave trade and Ghana's rich history.",
    price: 'GHS 40',
    priceValue: 40,
    priceUnit: '/ person',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD8O36nF3FQWEV3q1ubMPQTfowJJrgnOkE2VDBE1fGjhEwz55wzqmWE5c69TFC7vFp_rw_KvMMKZ5mKV_fkGRMTKCfuVRc9MgUkc8hTCiv5vKuRdf_1ljdxmxhoHLGno6Vh9r6_Qi5ClZqNv0KQM9yu_Mscw4UjEXe6wm-0aFD0Ap24OYhdwYVfaTOLJhNn9TMbmBiMZ897X6p9eHD2MbWjX_PRh32dQFQBLPeSb9BfN6NSYS57z_EM6R7-jIQ4pLJwklvEJ0X5H3JQ',
    badge: {
      text: 'Must Visit',
      icon: 'star',
      type: 'must-visit',
    },
    alt: 'Cape Coast Castle at sunset',
  },
  {
    id: 'kakum-national-park',
    name: 'Kakum Canopy Walk',
    region: 'Central Region',
    score: 8.7,
    readinessPct: 94,
    rating: 4.8,
    category: 'Adventure',
    tags: ['Adventure', 'Nature'],
    description:
      'Experience the rainforest from 30 meters above the ground on a 330-meter-long canopy walkway.',
    price: 'GHS 60',
    priceValue: 60,
    priceUnit: '/ person',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDL0tCoh9nwLwerQivK_Ns-10h31GTOPREYom7WQ7MFuZkGKWVBJvik_rXIilmxjd2vRz_XlpqoCbsWZuRTyK7oGnlIlBVxlc2FLwy7NlpOOM8xNRZ6X0gDwyLOOrbFnINBJrp7lHBZGAaOk8wvcG_xJnv6uEJME4P9hfSGrj4GYtBtIFiWUYHzNOfAsvRyJsMslDcOSdEFcOg_ahAwTE8DmhwXDyAjS1oPnBZk90-6lbKuQmjNgXVtgFiJREmeadpcsoYe7QdXmP7j',
    badge: {
      text: 'Eco-Friendly',
      icon: 'eco',
      type: 'eco',
    },
    alt: 'Kakum Canopy Walkway aerial view',
  },
  {
    id: 'bonwire-kente-weaving',
    name: 'Bonwire Kente Weaving',
    region: 'Ashanti Region',
    score: 8.1,
    readinessPct: 91,
    rating: 4.6,
    category: 'Heritage Sites',
    tags: ['Culture', 'Art', 'Workshop'],
    description:
      'The birthplace of the world-famous Kente cloth. Learn the intricate art of hand-weaving from master craftsmen.',
    price: 'Free',
    priceValue: 0,
    priceUnit: 'entry',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDGC9IbvlqN7aZk8EGsINdc0lS8NMtbkCv6Iqs9TNJzhj0dBs8qCztv65qDuS_yUxWDT3tUcD9kHQrNPezYcQAP8hbEea5S3hTtAKK22nG6ZeYnb7DTeaQ8bR4e7nLDchSKzEstGhZ9-Wb-EX7MFMiLQ3JZRZVnI8OnSIGs_3-jx90-4qxYH3KV7kL1QIIcYbt2iDAPJ2qHhVlj60Qs_5OsQ7obl2xJqLuE5TZ1UsJz-vm2PGggZkBQV8-ZCsZEMAFKLqY0dVuQgLNq',
    alt: 'Bonwire Kente weavers at loom',
  },
  {
    id: 'mole-national-park',
    name: 'Mole National Park',
    region: 'Northern Region',
    score: 8.9,
    readinessPct: 89,
    rating: 4.7,
    category: 'Safari & Wildlife',
    tags: ['Safari', 'Wildlife'],
    description:
      "Ghana's largest wildlife refuge, home to elephants, leopards, and over 300 species of birds.",
    price: 'GHS 120',
    priceValue: 120,
    priceUnit: '/ day',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCC4xFPjziSkwQ7wl0OE9TjR1XjIl895E-5mYlOQCJtEvoClEEsA0zRtlENb9nFsFmFbk7TbWKpEZn045gVmMQmLy2xv2Q1nAohV-5aCyF7uzNRIR8b9eGI_8yB8Fta9Z0N8444pnyXilzDGZwV2iykp19-2H23LaYHOhMP6YmgjxMFm-EDReVHyPO_RC_Sl3vhphWB4RiPFIpIVOJCP1HnPud5CZvhV338I-WGcyHoXfVl5tMoeOktIWEHJQwWPbdNrXi83mATzMKb',
    alt: 'African elephants in Mole National Park',
  },
  {
    id: 'boti-falls',
    name: 'Boti Falls',
    region: 'Eastern Region',
    score: 7.8,
    readinessPct: 85,
    rating: 4.5,
    category: 'Adventure',
    tags: ['Nature', 'Hiking'],
    description:
      'A hidden gem featuring twin waterfalls, umbrella rocks, and a three-headed palm tree.',
    price: 'GHS 25',
    priceValue: 25,
    priceUnit: '/ entry',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAvGauoKDrHrWvk8wfiO-zKhJIctlFzy8NYjmaTWXVbjZQUUdj9f85M2EVBx8h_0J0guryLZQUhE6dhxE7rLDN1AYCDNtVQFVmXwgs7pA7v6p06rXF-H3fue25hbtmqUcEBrctDImCxm21EusATqDdSituGMsx67QBBoGTlM797uc2JsudmMrvpISkMDTDoZF7TqOrLnTKt9I8gdsQ8iEY5ttz2VRDrkIlUfeY8yFHCQ61iwt2kwgtiHeXQ9OzG63eL0LQTm8lvMOsu',
    alt: 'Twin waterfalls of Boti Falls',
  },
  {
    id: 'nkrumah-memorial',
    name: 'Nkrumah Memorial',
    region: 'Greater Accra',
    score: 9.5,
    readinessPct: 96,
    rating: 4.9,
    category: 'Heritage Sites',
    tags: ['History', 'Museum', 'Urban'],
    description:
      "Dedicated to Ghana's first president, this memorial park is a masterpiece of modern African architecture.",
    price: 'GHS 50',
    priceValue: 50,
    priceUnit: '/ entry',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCf3xOmwSXPv3JCMVQXIohPDDEuJFQuSfMvqqoX-aVnBnCx0Gvp2UKW9rB-FSo5G_cZRvtN_iy9r9lhUsEtzhjKaZMeP1BYzHKaUONWYXz1BTzP_kb3B7GKFflthKaDNJeHLgmKyUS8u0pGZ_iEiFua1TMoJrR1QUB-F58FYWX1lOWSc5WOXNBZDFFOXvCiTqyUC8wqU14i7PTtQadKTcuyJW9fEMOESD9KiugQZZPyZpmpIq6r_Xs3zACfLgfJxn6aDelA-tWwGL8R',
    alt: 'Kwame Nkrumah Memorial Park mausoleum',
  },
];

// ---------------------------------------------------------------------------
// Filter vocabulary
// ---------------------------------------------------------------------------

const CATEGORY_PRESENTATION: Record<string, { icon: string; iconTone: string }> = {
  cultural: { icon: 'palette', iconTone: 'text-brown' },
  historical: { icon: 'account_balance', iconTone: 'text-brown' },
  natural: { icon: 'park', iconTone: 'text-primary' },
  recreational: { icon: 'hiking', iconTone: 'text-sunset' },
  community: { icon: 'groups', iconTone: 'text-ocean' },
};

const REGIONS = ['All Regions', 'Greater Accra', 'Ashanti Region', 'Central Region', 'Volta Region', 'Northern Region', 'Eastern Region'];

const ACCESSIBILITY = ['Wheelchair', 'Family Friendly', 'Guided Tours'];

const SORTS = [
  { value: 'Recommended', label: 'Recommended' },
  { value: 'Price Low-High', label: 'Price: low to high' },
  { value: 'Name A-Z', label: 'Name: A to Z' },
];

const SEARCH_SUGGESTIONS = ['Cape Coast', 'Kakum', 'Mole', 'Kente'];
const QUICK_MOODS = [
  { label: 'All Ghana', query: '', dot: 'bg-primary' },
  { label: 'Coastal Forts', query: 'Coastal', dot: 'bg-ocean' },
  { label: 'Rainforest & Falls', query: 'Nature', dot: 'bg-primary' },
  { label: 'Savannah Safari', query: 'Safari', dot: 'bg-sunset' },
  { label: 'Royal Kente', query: 'Kente', dot: 'bg-gold' },
];

/** Price slider ceiling — at the cap the filter means "any price". */
const PRICE_CAP = 200;
const SAVED_KEY = 'ghx:saved-attractions';

function matchesCategory(item: AttractionItem, cat: string) {
  const normalized = cat.toLowerCase();
  return item.category.toLowerCase() === normalized || item.tags.some((tag) => tag.toLowerCase() === normalized);
}

function formatPrice(item: AttractionItem) {
  if (item.priceKnown === false) return 'Price on request';
  return item.priceValue === 0 ? 'Free' : `₵${item.priceValue}`;
}

const FALLBACK_GALLERY = [
  '/images/Elmina Castle.png',
  '/images/Boti Falls.png',
  '/images/Manhyia Palace Museum.png',
  '/images/Mole National Park.png',
  '/images/Wli Falls.png',
  '/images/Independence Square.png',
  '/images/Aburi Botanical Gardens.png',
  '/images/Lake Volta.png',
];

function pickFallbackImage(name: string, region: string, category: string, index = 0): string {
  const hay = `${name} ${region} ${category}`.toLowerCase();
  if (hay.includes('elmina') || hay.includes('cape coast') || hay.includes('castle') || hay.includes('fort')) {
    return encodeURI('/images/Elmina Castle.png');
  }
  if (hay.includes('mole') || hay.includes('safari') || hay.includes('savannah') || hay.includes('northern')) {
    return encodeURI('/images/Mole National Park.png');
  }
  if (hay.includes('wli') || hay.includes('volta')) {
    return encodeURI('/images/Wli Falls.png');
  }
  if (hay.includes('boti') || hay.includes('waterfall') || hay.includes('eastern')) {
    return encodeURI('/images/Boti Falls.png');
  }
  if (hay.includes('manhyia') || hay.includes('ashanti') || hay.includes('kumasi') || hay.includes('kente')) {
    return encodeURI('/images/Manhyia Palace Museum.png');
  }
  if (hay.includes('aburi') || hay.includes('botanical') || hay.includes('kakum') || hay.includes('rainforest')) {
    return encodeURI('/images/Aburi Botanical Gardens.png');
  }
  if (hay.includes('accra') || hay.includes('nkrumah') || hay.includes('independence')) {
    return encodeURI('/images/Independence Square.png');
  }
  return encodeURI(FALLBACK_GALLERY[index % FALLBACK_GALLERY.length]);
}

function safeAttractionImage(raw: string | undefined, name: string, region: string, category: string, index: number): string {
  if (!raw) return pickFallbackImage(name, region, category, index);
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) return encodeURI(trimmed);
  if (/^https?:\/\//i.test(trimmed) && !trimmed.includes('example.com')) return trimmed;
  return pickFallbackImage(name, region, category, index);
}

function mapAttraction(attraction: ApiAttraction, index = 0): AttractionItem {
  const priceValue = attraction.entry_fee_ghs ?? 0;
  const priceKnown = attraction.entry_fee_ghs !== null;
  const tags = [...new Set([attraction.category, ...attraction.amenities])].filter(Boolean);

  return {
    id: attraction.id,
    name: attraction.name,
    region: attraction.region,
    score: 0,
    readinessPct: 0,
    rating: 0,
    category: attraction.category,
    tags,
    description: attraction.short_description || attraction.description,
    price: !priceKnown ? 'Price on request' : priceValue === 0 ? 'Free' : `GHS ${priceValue}`,
    priceValue,
    priceKnown,
    priceUnit: '/ person',
    image: safeAttractionImage(attraction.images[0], attraction.name, attraction.region, attraction.category, index),
    isAvailable: attraction.is_available,
    alt: attraction.name,
  };
}

// ---------------------------------------------------------------------------
// Skeleton — used as the Suspense fallback while search params resolve
// ---------------------------------------------------------------------------

export function AttractionsCatalogSkeleton() {
  return (
    <div className="w-full" aria-busy="true" aria-label="Loading attractions">
      <div className="mx-auto max-w-7xl px-container-padding-mobile pb-8 pt-8 md:px-10 md:pt-14 lg:px-container-padding-desktop">
        <div className="skeleton h-3 w-28 rounded-full" />
        <div className="skeleton mt-6 h-12 w-3/4 max-w-xl rounded-xl md:h-16" />
        <div className="skeleton mt-5 h-4 w-full max-w-lg rounded-full" />
        <div className="skeleton mt-2 h-4 w-2/3 max-w-md rounded-full" />
      </div>
      <div className="border-y border-outline-variant/60">
        <div className="mx-auto flex max-w-7xl gap-3 px-container-padding-mobile py-3 md:px-10 lg:px-container-padding-desktop">
          <div className="skeleton h-11 w-full max-w-xs rounded-full" />
          <div className="skeleton hidden h-11 w-28 rounded-full md:block" />
          <div className="skeleton hidden h-11 w-28 rounded-full md:block" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-container-padding-mobile py-10 sm:grid-cols-2 md:px-10 lg:grid-cols-3 lg:px-container-padding-desktop">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-3xl border border-outline-variant/60 bg-surface-container-lowest p-2">
            <div className="skeleton aspect-[4/3] rounded-2xl" />
            <div className="space-y-3 px-3 pb-3 pt-4">
              <div className="skeleton h-3 w-24 rounded-full" />
              <div className="skeleton h-6 w-2/3 rounded-lg" />
              <div className="skeleton h-3 w-full rounded-full" />
              <div className="skeleton h-3 w-4/5 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

export function AttractionsCatalog() {
  const searchParams = useSearchParams();
  const qParam = searchParams?.get('q') ?? '';
  const regionParam = searchParams?.get('region') ?? '';

  const initialRegion = useMemo(() => {
    if (!regionParam) return 'All Regions';
    const match = REGIONS.find((r) => r.toLowerCase().replace(/[^a-z0-9]+/g, '-').includes(regionParam.toLowerCase()));
    return match ?? 'All Regions';
  }, [regionParam]);

  const [searchQuery, setSearchQuery] = useState(qParam);
  const [attractions, setAttractions] = useState<AttractionItem[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Empty array = every category (the "All" chip).
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedRegion, setSelectedRegion] = useState(initialRegion);
  const [savedOnly, setSavedOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(PRICE_CAP);
  const [selectedAccessibility, setSelectedAccessibility] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState('Recommended');
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [favoriteRecordIds, setFavoriteRecordIds] = useState<Record<string, string>>({});
  const [favoriteBusyId, setFavoriteBusyId] = useState<string | null>(null);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const [stuck, setStuck] = useState(false);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const panelCloseRef = useRef<HTMLButtonElement>(null);
  const favoritesLoaded = useRef(false);

  const apiFilters = useMemo(
    () => ({
      page: 1,
      per_page: 100,
      ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      ...(selectedRegion !== 'All Regions' ? { region: selectedRegion } : {}),
      ...(selectedCategories.length === 1 ? { category: selectedCategories[0] } : {}),
    }),
    [searchQuery, selectedRegion, selectedCategories],
  );

  const loadMoreAttractions = useCallback(async () => {
    if (!pagination?.has_next || loadingMore) return;
    setLoadingMore(true);
    setLoadError(null);
    try {
      const response = await attractionsApi.list({ ...apiFilters, page: pagination.page + 1 });
      setAttractions((current) => [...current, ...response.items.map(mapAttraction)]);
      setPagination(response.pagination);
    } catch (error) {
      setLoadError(getApiErrorMessage(error, 'Could not load more attractions.'));
    } finally {
      setLoadingMore(false);
    }
  }, [apiFilters, loadingMore, pagination]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const response = await attractionsApi.list(apiFilters, controller.signal);
        setAttractions(response.items.map(mapAttraction));
        setPagination(response.pagination);
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadError(getApiErrorMessage(error, 'Could not load attractions.'));
        setAttractions([]);
        setPagination(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, searchQuery.trim() ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [apiFilters, reloadKey, searchQuery]);

  // Header search navigates to /attractions?q=… — keep the field in sync.
  useEffect(() => {
    setSearchQuery(qParam);
  }, [qParam]);

  useEffect(() => {
    if (initialRegion !== 'All Regions') setSelectedRegion(initialRegion);
  }, [initialRegion]);

  // Saved places persist locally so hearts survive a refresh.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_KEY);
      if (raw) setFavorites(JSON.parse(raw));
    } catch {
      /* ignore malformed storage */
    }
    favoritesLoaded.current = true;
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) return;

    let active = true;
    favoritesApi.list(token).then((response) => {
      if (!active) return;
      const recordIds: Record<string, string> = {};
      response.items.forEach((favorite) => {
        recordIds[favorite.attraction_id] = favorite.id;
      });
      setFavoriteRecordIds(recordIds);
      setFavorites(Object.fromEntries(Object.keys(recordIds).map((id) => [id, true])));
      favoritesLoaded.current = true;
    }).catch((error: unknown) => {
      if (active) setToast({ id: Date.now(), text: getApiErrorMessage(error, 'Could not load saved places.') });
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!favoritesLoaded.current) return;
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(favorites));
    } catch {
      /* storage may be unavailable (private mode) */
    }
  }, [favorites]);

  // Elevate the filter bar once it pins under the header.
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), {
      rootMargin: '-66px 0px 0px 0px',
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Filter sheet: lock scroll, close on Escape, move focus inside.
  useEffect(() => {
    if (!panelOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => panelCloseRef.current?.focus(), 60);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [panelOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const toggleAccessibility = (acc: string) => {
    setSelectedAccessibility((prev) => (prev.includes(acc) ? prev.filter((a) => a !== acc) : [...prev, acc]));
  };

  const toggleFavorite = async (item: AttractionItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const willSave = !favorites[item.id];

    const token = getAccessToken();
    if (token) {
      setFavoriteBusyId(item.id);
      try {
        if (willSave) {
          const favorite = await favoritesApi.add(item.id, token);
          setFavoriteRecordIds((current) => ({ ...current, [item.id]: favorite.id }));
        } else {
          const favoriteId = favoriteRecordIds[item.id];
          if (!favoriteId) throw new Error('Saved place could not be found. Refresh and try again.');
          await favoritesApi.remove(favoriteId, token);
          setFavoriteRecordIds((current) => {
            const next = { ...current };
            delete next[item.id];
            return next;
          });
        }
      } catch (error) {
        setToast({ id: Date.now(), text: getApiErrorMessage(error, 'Could not update saved places.') });
        setFavoriteBusyId(null);
        return;
      }
      setFavoriteBusyId(null);
    }

    setFavorites((prev) => ({ ...prev, [item.id]: willSave }));
    if (willSave) {
      setPoppedId(item.id);
      window.setTimeout(() => setPoppedId((cur) => (cur === item.id ? null : cur)), 500);
    }
    setToast({ id: Date.now(), text: willSave ? `${item.name} saved to your trip list` : `Removed ${item.name}` });
  };

  const handleClearAll = () => {
    setSearchQuery('');
    setSelectedCategories([]);
    setSelectedRegion('All Regions');
    setSavedOnly(false);
    setMaxPrice(PRICE_CAP);
    setSelectedAccessibility([]);
  };

  const filteredAttractions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attractions.filter((item) => {
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.region.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.tags.some((tag) => tag.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (selectedRegion !== 'All Regions' && !item.region.toLowerCase().includes(selectedRegion.toLowerCase())) return false;
      if (selectedCategories.length > 0 && !selectedCategories.some((cat) => matchesCategory(item, cat))) return false;
      if (savedOnly && !favorites[item.id]) return false;
      if (maxPrice < PRICE_CAP && (item.priceKnown === false || item.priceValue > maxPrice)) return false;
      if (selectedAccessibility.length > 0 && !selectedAccessibility.every((acc) => item.tags.some((tag) => tag.toLowerCase().includes(acc.toLowerCase())))) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === 'Price Low-High') return a.priceValue - b.priceValue;
      if (sortBy === 'Name A-Z') return a.name.localeCompare(b.name);
      return 0; // Recommended
    });
  }, [attractions, searchQuery, selectedCategories, selectedRegion, savedOnly, favorites, maxPrice, selectedAccessibility, sortBy]);

  const categories = useMemo(() => [...new Set(attractions.map((item) => item.category).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .map((value) => ({
      value,
      label: value,
      icon: CATEGORY_PRESENTATION[value.toLowerCase()]?.icon ?? 'place',
      iconTone: CATEGORY_PRESENTATION[value.toLowerCase()]?.iconTone ?? 'text-primary',
    })), [attractions]);

  const regions = useMemo(() => ['All Regions', ...new Set(attractions.map((item) => item.region).filter(Boolean))], [attractions]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    categories.forEach((category) => {
      counts[category.value] = attractions.filter((item) => matchesCategory(item, category.value)).length;
    });
    return counts;
  }, [attractions, categories]);

  const stats = useMemo(() => {
    const regionCount = new Set(attractions.map((item) => item.region)).size;
    const categoryCount = new Set(attractions.map((item) => item.category)).size;
    return { places: pagination?.total ?? attractions.length, regions: regionCount, categories: categoryCount };
  }, [attractions, pagination]);

  const panelFilterCount =
    (selectedRegion !== 'All Regions' ? 1 : 0) + (maxPrice < PRICE_CAP ? 1 : 0) + selectedAccessibility.length;

  const activeTags: { key: string; label: string; onRemove: () => void }[] = [
    ...(searchQuery.trim() ? [{ key: 'q', label: `“${searchQuery.trim()}”`, onRemove: () => setSearchQuery('') }] : []),
    ...(selectedRegion !== 'All Regions' ? [{ key: 'region', label: selectedRegion, onRemove: () => setSelectedRegion('All Regions') }] : []),
    ...(savedOnly ? [{ key: 'saved', label: 'Saved only', onRemove: () => setSavedOnly(false) }] : []),
    ...(maxPrice < PRICE_CAP ? [{ key: 'price', label: `Up to ₵${maxPrice}`, onRemove: () => setMaxPrice(PRICE_CAP) }] : []),
    ...selectedAccessibility.map((acc) => ({ key: `acc-${acc}`, label: acc, onRemove: () => toggleAccessibility(acc) })),
  ];

  // Re-keying the grid replays the stagger entrance whenever results change.
  const gridKey = filteredAttractions.map((a) => a.id).join('|') || 'empty';
  const savedCount = Object.values(favorites).filter(Boolean).length;

  const container = 'mx-auto max-w-7xl px-container-padding-mobile md:px-10 lg:px-container-padding-desktop';

  return (
    <div className="w-full">
      <style>{`
        @keyframes ghx-heart-pop {
          0% { transform: scale(1); }
          35% { transform: scale(1.32); }
          65% { transform: scale(0.92); }
          100% { transform: scale(1); }
        }
        .ghx-heart-pop { animation: ghx-heart-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1); }
        .ghx-range { -webkit-appearance: none; appearance: none; height: 5px; border-radius: 999px; outline: none; }
        .ghx-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 22px; height: 22px; border-radius: 999px; background: #fff; border: 2px solid #0b6623; box-shadow: 0 2px 6px rgba(13,18,14,0.2); cursor: pointer; transition: transform 0.2s; }
        .ghx-range::-webkit-slider-thumb:hover { transform: scale(1.1); }
        .ghx-range::-moz-range-thumb { width: 22px; height: 22px; border-radius: 999px; background: #fff; border: 2px solid #0b6623; box-shadow: 0 2px 6px rgba(13,18,14,0.2); cursor: pointer; }
        .ghx-range:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 6px rgba(11,102,35,0.16); }
      `}</style>

      {/* ------------------------------------------------------------ */}
      {/* Intro                                                        */}
      {/* ------------------------------------------------------------ */}
      <section className="relative isolate overflow-hidden border-b border-[#31483a] bg-[#101b15] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_10%,rgba(27,106,67,0.28),transparent_38%),radial-gradient(ellipse_at_10%_100%,rgba(232,169,60,0.10),transparent_34%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />

        <div className={`${container} relative pb-9 pt-6 md:pb-14 md:pt-8`}>
          <nav aria-label="Breadcrumb" className="animate-fade-in text-[13px] text-white/60">
            <ol className="flex items-center gap-2">
              <li><Link href="/" className="transition-colors hover:text-white">Home</Link></li>
              <li aria-hidden="true" className="text-white/30">/</li>
              <li aria-current="page" className="font-medium text-white">Explore Ghana</li>
            </ol>
          </nav>

          <div className="mt-7 grid items-center gap-9 md:mt-9 md:grid-cols-[1.06fr_.94fr] md:gap-10 lg:gap-16">
            <div className="relative z-10 py-2">
              <p className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-[#d5ad58]/30 bg-[#d5ad58]/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.22em] text-[#f0cd83]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e9b950] shadow-[0_0_12px_#e9b950]" />
                Your next story starts here
              </p>
              <h1 className="mt-5 max-w-2xl animate-fade-up font-display text-[42px] font-normal leading-[1.02] tracking-tight text-white sm:text-[52px] md:text-[60px] lg:text-[68px]" style={{ animationDelay: '80ms' }}>
                Ghana, one <span className="italic text-[#e7bd68]">wonder</span> at a time.
              </h1>
              <p className="mt-5 max-w-xl animate-fade-up text-[15px] leading-7 text-[#d2ddd4]/80 sm:text-[16px]" style={{ animationDelay: '150ms' }}>
                Follow the coast, wander the rainforest, meet the savannah. Find remarkable places and arrive ready for the experience.
              </p>

              <div className="mt-7 flex flex-wrap gap-2.5 animate-fade-up" style={{ animationDelay: '220ms' }}>
                {QUICK_MOODS.map((m) => {
                  const active = (m.query === '' && !searchQuery.trim()) || searchQuery.trim().toLowerCase() === m.query.toLowerCase();
                  return (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => setSearchQuery(m.query)}
                      className={`press inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-medium transition-all sm:text-[13px] ${
                        active
                          ? 'border-[#e7bd68] bg-[#e7bd68] text-[#142017] shadow-[0_5px_22px_rgba(231,189,104,.18)]'
                          : 'border-white/15 bg-white/[0.045] text-white/80 hover:border-white/35 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${m.dot}`} aria-hidden="true" />
                      {m.label}
                    </button>
                  );
                })}
              </div>

              <dl className="mt-8 flex max-w-lg divide-x divide-white/15 border-t border-white/10 pt-5 animate-fade-up" style={{ animationDelay: '280ms' }}>
                {[
                  { label: 'Curated places', value: `${stats.places}` },
                  { label: 'Regions to roam', value: `${stats.regions}` },
                  { label: 'Categories', value: `${stats.categories}` },
                ].map((item) => (
                  <div key={item.label} className="flex-1 px-3 first:pl-0 sm:px-5">
                    <dt className="text-[9px] font-semibold uppercase tracking-[.16em] text-white/45 sm:text-[10px]">{item.label}</dt>
                    <dd className="mt-1 font-display text-[24px] leading-none text-white sm:text-[28px]">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="relative mx-auto w-full max-w-[520px] animate-fade-up" style={{ animationDelay: '180ms' }}>
              <div aria-hidden="true" className="absolute -inset-5 rounded-[2.5rem] bg-[#b38c43]/[0.08] blur-2xl" />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#17251c]/90 p-4 shadow-[0_32px_90px_-35px_rgba(0,0,0,.8)] backdrop-blur-xl sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[.24em] text-[#d7b765]">The Ghana edit</p>
                    <h2 className="mt-1 font-display text-[22px] font-medium tracking-tight text-white sm:text-[25px]">A country of many worlds</h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7cb78f]/20 bg-[#7cb78f]/10 px-2.5 py-1.5 text-[10px] font-medium text-[#b9dfc2]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#80c78e]" /> {stats.regions} regions
                  </span>
                </div>

                <div className="group relative mt-3 flex h-[300px] items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_50%_48%,rgba(74,112,75,.3),rgba(20,36,27,.16)_58%,transparent_78%)] sm:h-[350px]">
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(rgba(199,221,199,.35)_0.7px,transparent_0.7px)] [background-size:16px_16px]" />
                  <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d2aa57]/[0.08] blur-3xl" />
                  <Image
                    src="/images/ghanaMap.png"
                    alt="Illustrated map of Ghana highlighting its regions and notable attractions"
                    width={403}
                    height={563}
                    priority
                    sizes="(min-width: 768px) 28vw, 75vw"
                    className="relative z-10 h-full w-auto max-w-full object-contain drop-shadow-[0_20px_32px_rgba(0,0,0,.4)] transition-transform duration-700 ease-out group-hover:scale-[1.025]"
                  />
                </div>
                <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.035] px-3.5 py-2.5">
                  <span className="material-symbols-outlined text-[17px] text-[#e7bd68]" aria-hidden="true">explore</span>
                  <span className="text-[11px] leading-relaxed text-white/65">
                    From northern savannahs to the Atlantic coast, Ghana is yours to discover.
                  </span>
                </div>
              </div>
              <div className="absolute -right-3 -top-4 hidden rotate-3 rounded-xl border border-gold/35 bg-[#14221a] px-3 py-2 text-white shadow-xl sm:block">
                <span className="block text-[8px] font-bold uppercase tracking-[.17em] text-white/70">Made for discovery</span>
                <span className="ghana-gradient-text mt-0.5 block font-display text-[14px] font-semibold italic">Akwaaba ✦</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Sticky filter bar                                            */}
      {/* ------------------------------------------------------------ */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px" />
      <div
        className={`sticky top-[64px] z-30 border-y transition-[background-color,box-shadow,border-color] duration-500 ease-out-expo ${
          stuck
            ? 'border-outline-variant/70 bg-surface/90 shadow-[0_12px_24px_-20px_rgba(18,32,25,0.35)] backdrop-blur-xl'
            : 'border-outline-variant/50 bg-surface'
        }`}
      >
        <div className={`${container} flex flex-col gap-3 py-3 md:flex-row md:items-center md:gap-4`}>
          <div className="flex items-center gap-2 md:contents">
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="group relative flex-1 md:w-72 md:flex-none"
            >
              <label htmlFor="catalog-search" className="sr-only">
                Search attractions
              </label>
              <span className="material-symbols-outlined pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-outline transition-colors group-focus-within:text-primary">
                search
              </span>
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search places, regions, tags"
                className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-2.5 pl-11 pr-10 text-[15px] text-on-surface transition placeholder:text-outline focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 animate-scale-in items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </form>

            {/* Mobile filters trigger sits beside search */}
            <FiltersButton count={panelFilterCount} onClick={() => setPanelOpen(true)} className="md:hidden" compact />
          </div>

          <div
            role="group"
            aria-label="Categories"
            className="-mx-container-padding-mobile flex gap-2 overflow-x-auto px-container-padding-mobile hide-scrollbar md:mx-0 md:flex-1 md:px-0"
          >
            <Chip active={selectedCategories.length === 0 && !savedOnly} onClick={() => { setSelectedCategories([]); setSavedOnly(false); }} icon="explore" iconTone="text-primary">
              All
            </Chip>
            {categories.map((cat) => (
              <Chip
                key={cat.value}
                active={selectedCategories.includes(cat.value)}
                onClick={() => toggleCategory(cat.value)}
                icon={cat.icon}
                iconTone={cat.iconTone}
                count={categoryCounts[cat.value]}
              >
                {cat.label}
              </Chip>
            ))}
            {savedCount > 0 && (
              <Chip
                active={savedOnly}
                onClick={() => setSavedOnly((v) => !v)}
                icon="favorite"
                iconTone="text-sunset"
                count={savedCount}
              >
                Saved
              </Chip>
            )}
          </div>

          <FiltersButton count={panelFilterCount} onClick={() => setPanelOpen(true)} className="hidden md:inline-flex" />
        </div>
      </div>

      {/* ------------------------------------------------------------ */}
      {/* Results                                                      */}
      {/* ------------------------------------------------------------ */}
      <section className={`${container} pb-20 pt-6 md:pt-8`} aria-labelledby="results-heading">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 id="results-heading" className="text-[15px] font-semibold text-on-surface" aria-live="polite">
              <span className="tabular">{filteredAttractions.length}</span>{' '}
              {filteredAttractions.length === 1 ? 'place' : 'places'}
              {searchQuery.trim() ? (
                <span className="font-normal text-on-surface-variant"> for “{searchQuery.trim()}”</span>
              ) : (
                <span className="font-normal text-on-surface-variant"> across Ghana</span>
              )}
            </h2>
            {savedCount > 0 && (
              <span className="inline-flex animate-fade-in items-center gap-1 text-[13px] text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px] text-clay" style={{ fontVariationSettings: "'FILL' 1" }}>
                  favorite
                </span>
                <span className="tabular">{savedCount}</span> saved
              </span>
            )}
          </div>

          <label className="relative inline-flex items-center gap-2 text-[14px] text-on-surface-variant">
            <span className="hidden sm:inline">Sort by</span>
            <span className="sr-only sm:hidden">Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="cursor-pointer appearance-none rounded-full border border-outline-variant bg-surface-container-lowest py-2 pl-4 pr-9 text-[14px] font-medium text-on-surface transition hover:border-on-surface/30 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <span className="material-symbols-outlined pointer-events-none absolute right-3 text-[18px] text-on-surface-variant">
              expand_more
            </span>
          </label>
        </div>

        {activeTags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeTags.map((tag) => (
              <button
                key={tag.key}
                onClick={tag.onRemove}
                className="press group inline-flex animate-scale-in items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-primary"
                aria-label={`Remove filter ${tag.label}`}
              >
                {tag.label}
                <span className="material-symbols-outlined text-[16px] opacity-70 transition-opacity group-hover:opacity-100">close</span>
              </button>
            ))}
            <button onClick={handleClearAll} className="link-underline ml-1 text-[13px] font-medium text-primary">
              Clear all
            </button>
          </div>
        )}

        {loadError && (
          <div role="alert" className="mt-6 flex flex-col gap-3 rounded-2xl border border-error/30 bg-error/[0.04] px-5 py-4 text-[14px] text-on-surface sm:flex-row sm:items-center sm:justify-between">
            <p>{loadError}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="press shrink-0 rounded-full bg-ink px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-primary"
            >
              Try again
            </button>
          </div>
        )}

        {loading && attractions.length === 0 && !loadError ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading attractions" aria-busy="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="rounded-3xl border border-outline-variant/70 bg-surface-container-lowest p-2.5">
                <div className="skeleton aspect-[4/3] rounded-2xl" />
                <div className="space-y-3 p-3">
                  <div className="skeleton h-3 w-24 rounded-full" />
                  <div className="skeleton h-6 w-2/3 rounded-lg" />
                  <div className="skeleton h-3 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : !loadError && filteredAttractions.length > 0 ? (
          <>
            <ul key={gridKey} className="stagger mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {filteredAttractions.map((item, index) => (
                <li key={item.id} style={{ ['--i' as string]: index }}>
                  <AttractionCard
                    item={item}
                    index={index}
                    saved={!!favorites[item.id]}
                    popping={poppedId === item.id}
                    busy={favoriteBusyId === item.id}
                    onToggleSave={(e) => toggleFavorite(item, e)}
                  />
                </li>
              ))}
            </ul>

            {pagination?.has_next && (
              <div className="mt-12 flex justify-center">
                <button
                  type="button"
                  onClick={loadMoreAttractions}
                  disabled={loadingMore}
                  className="press inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-5 py-3 text-[14px] font-medium text-on-surface transition-colors hover:border-primary/40 disabled:cursor-wait disabled:opacity-70"
                >
                  {loadingMore && <span className="h-4 w-4 animate-spin rounded-full border-2 border-outline-variant border-t-primary" aria-hidden="true" />}
                  {loadingMore ? 'Loading places…' : 'Load more places'}
                </button>
              </div>
            )}
          </>
        ) : !loading && !loadError ? (
          <div className="mx-auto mt-10 flex max-w-md animate-fade-up flex-col items-center py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-outline-variant text-on-surface-variant">
              <span className="material-symbols-outlined">travel_explore</span>
            </span>
            <h3 className="mt-5 font-display text-[28px] tracking-tight text-on-surface">No matches — try clearing filters</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-on-surface-variant">
              Nothing fits that combination yet. Loosen a filter, or try one of the places travellers search for most.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {SEARCH_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    handleClearAll();
                    setSearchQuery(s);
                  }}
                  className="press rounded-full border border-outline-variant bg-surface-container-lowest px-3.5 py-1.5 text-[13px] font-medium text-on-surface transition-colors hover:border-on-surface/30"
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              onClick={handleClearAll}
              className="press mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-primary"
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
              Clear all filters
            </button>
          </div>
        ) : null}
      </section>

      {/* ------------------------------------------------------------ */}
      {/* Filter sheet (bottom sheet on mobile, side drawer on desktop) */}
      {/* ------------------------------------------------------------ */}
      <div className={`fixed inset-0 z-[70] ${panelOpen ? 'pointer-events-auto' : 'pointer-events-none'}`} aria-hidden={!panelOpen}>
        <div
          onClick={() => setPanelOpen(false)}
          className={`absolute inset-0 bg-ink/40 transition-opacity duration-500 ${panelOpen ? 'opacity-100' : 'opacity-0'}`}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="filters-title"
          className={`absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-surface shadow-lift transition-all duration-500 ease-out-expo md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[420px] md:rounded-none md:rounded-l-3xl ${
            panelOpen ? 'visible translate-x-0 translate-y-0' : 'invisible translate-y-full md:translate-x-full md:translate-y-0'
          }`}
        >
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-outline-variant md:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between border-b border-outline-variant/60 px-6 py-4">
            <h2 id="filters-title" className="font-display text-[22px] tracking-tight">
              Filters
            </h2>
            <button
              ref={panelCloseRef}
              onClick={() => setPanelOpen(false)}
              aria-label="Close filters"
              className="press flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-surface-container"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
            <fieldset>
              <legend className="text-[15px] font-semibold text-on-surface">Region</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {regions.map((region) => {
                  const active = selectedRegion === region;
                  return (
                    <button
                      key={region}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedRegion(region)}
                      className={`press rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-all duration-300 ${
                        active
                          ? 'border-ink bg-ink text-white'
                          : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-on-surface/30'
                      }`}
                    >
                      {region === 'All Regions' ? 'Anywhere' : region}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="border-t border-outline-variant/60 pt-6">
              <div className="flex items-baseline justify-between">
                <label htmlFor="price-range" className="text-[15px] font-semibold text-on-surface">
                  Price per person
                </label>
                <span className="tabular text-[14px] font-medium text-primary">
                  {maxPrice >= PRICE_CAP ? 'Any price' : maxPrice === 0 ? 'Free only' : `Up to ₵${maxPrice}`}
                </span>
              </div>
              <input
                id="price-range"
                type="range"
                min={0}
                max={PRICE_CAP}
                step={10}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="ghx-range mt-5 w-full cursor-pointer"
                style={{
                  background: `linear-gradient(to right, #0b6623 0%, #ea6a15 ${(maxPrice / PRICE_CAP) * 100}%, #d6ccbe ${(maxPrice / PRICE_CAP) * 100}%)`,
                }}
              />
              <div className="tabular mt-2 flex justify-between text-[12px] text-on-surface-variant">
                <span>Free</span>
                <span>₵{PRICE_CAP}+</span>
              </div>
            </div>

            <fieldset className="border-t border-outline-variant/60 pt-6">
              <legend className="text-[15px] font-semibold text-on-surface">Accessibility</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {ACCESSIBILITY.map((acc) => {
                  const active = selectedAccessibility.includes(acc);
                  return (
                    <button
                      key={acc}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleAccessibility(acc)}
                      className={`press inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-all duration-300 ${
                        active
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-on-surface/30'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined overflow-hidden text-[16px] transition-all duration-300 ${
                          active ? 'w-4 opacity-100' : 'w-0 opacity-0'
                        }`}
                      >
                        check
                      </span>
                      {acc}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <div
            className="flex items-center justify-between gap-4 border-t border-outline-variant/60 px-6 py-4"
            style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
          >
            <button onClick={handleClearAll} className="link-underline text-[14px] font-medium text-on-surface">
              Clear all
            </button>
            <button
              onClick={() => setPanelOpen(false)}
              className="press rounded-full bg-ink px-6 py-3 text-[14px] font-medium text-white transition-colors hover:bg-primary"
            >
              Show <span className="tabular">{filteredAttractions.length}</span>{' '}
              {filteredAttractions.length === 1 ? 'place' : 'places'}
            </button>
          </div>
        </div>
      </div>

      {/* Toast — sits above the floating mobile nav */}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-8" aria-live="polite">
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto inline-flex animate-fade-up items-center gap-2.5 rounded-full bg-ink px-4 py-2.5 text-[14px] text-white shadow-lift"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
              favorite
            </span>
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

function Chip({
  active,
  onClick,
  icon,
  iconTone = 'text-primary',
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: string;
  iconTone?: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-[14px] font-medium transition-all duration-300 ease-out-expo ${
        active
          ? 'border-ink bg-ink text-white shadow-soft'
          : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-primary/40 hover:text-ink'
      }`}
    >
      <span
        className={`material-symbols-outlined text-[18px] ${active ? 'text-gold' : iconTone}`}
        style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
      >
        {icon}
      </span>
      {children}
      {typeof count === 'number' && (
        <span className={`tabular text-[12px] transition-colors ${active ? 'text-white/70' : 'text-outline'}`}>{count}</span>
      )}
    </button>
  );
}

function FiltersButton({
  count,
  onClick,
  className = '',
  compact = false,
}: {
  count: number;
  onClick: () => void;
  className?: string;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={compact ? `Filters${count ? ` (${count} active)` : ''}` : undefined}
      className={`press relative shrink-0 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest text-[14px] font-medium text-on-surface transition-colors hover:border-on-surface/30 ${
        compact ? 'inline-flex h-11 w-11 justify-center' : 'px-4 py-2.5'
      } ${className}`}
    >
      <span className="material-symbols-outlined text-[20px]">tune</span>
      {!compact && 'Filters'}
      {count > 0 && (
        <span
          key={count}
          className={`tabular flex h-5 min-w-[20px] animate-scale-in items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-white ${
            compact ? 'absolute -right-1 -top-1' : ''
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function AttractionCard({
  item,
  index,
  saved,
  popping,
  busy,
  onToggleSave,
}: {
  item: AttractionItem;
  index: number;
  saved: boolean;
  popping: boolean;
  busy: boolean;
  onToggleSave: (e: React.MouseEvent) => void;
}) {
  const href = `/attractions/${item.id}`;
  const isCoastal = item.tags.includes('Coastal') || item.region === 'Greater Accra';
  const regionTone = isCoastal ? 'text-ocean' : item.region === 'Northern Region' ? 'text-sunset' : item.region === 'Ashanti Region' ? 'text-brown' : 'text-primary';

  return (
    <article className="card-lift group relative flex h-full flex-col rounded-3xl border border-outline-variant/70 bg-surface-container-lowest p-2.5 shadow-soft hover:border-primary/30">
      <div className="img-zoom relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-container">
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt={item.alt}
            loading={index > 2 ? 'lazy' : 'eager'}
            onError={(e) => {
              const fallback = pickFallbackImage(item.name, item.region, item.category, index);
              if (e.currentTarget.src !== new URL(fallback, window.location.origin).href) {
                e.currentTarget.src = fallback;
              }
            }}
            className="h-full w-full object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pickFallbackImage(item.name, item.region, item.category, index)}
            alt={item.alt}
            loading={index > 2 ? 'lazy' : 'eager'}
            className="h-full w-full object-cover"
          />
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-ink/70 via-ink/20 to-transparent" />

        {item.badge && (
          <span
            className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] shadow-soft ${
              item.badge.type === 'must-visit' ? 'bg-gold text-ink' : 'bg-primary text-white'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              {item.badge.icon}
            </span>
            {item.badge.text}
          </span>
        )}

        <button
          type="button"
          onClick={onToggleSave}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${item.name} from saved` : `Save ${item.name}`}
          disabled={busy}
          className="press absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-ink shadow-soft backdrop-blur-sm transition-colors hover:text-sunset disabled:cursor-wait disabled:opacity-70"
        >
          <span
            className={`material-symbols-outlined text-[22px] transition-colors duration-300 ${saved ? 'text-sunset' : ''} ${
              popping ? 'ghx-heart-pop' : ''
            }`}
            style={saved ? { fontVariationSettings: "'FILL' 1" } : undefined}
          >
            favorite
          </span>
        </button>

        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink/70 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur-md">
          <span className={`h-1.5 w-1.5 rounded-full ${item.isAvailable ? 'bg-primary-fixed' : 'bg-sunset'}`} />
          {item.isAvailable ? 'Available' : 'Check availability'}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-4">
        <div className="flex items-center justify-between gap-3 text-[12px]">
          <span className={`font-semibold uppercase tracking-[0.12em] ${regionTone}`}>{item.region}</span>
          {item.rating > 0 && (
            <span className="tabular inline-flex items-center gap-1 rounded-full bg-gold-tint px-2 py-0.5 font-semibold text-ink">
              <span className="material-symbols-outlined text-[14px] text-sunset" style={{ fontVariationSettings: "'FILL' 1" }}>
                star
              </span>
              {item.rating.toFixed(1)}
            </span>
          )}
        </div>

        <h3 className="mt-2 font-display text-[22px] font-medium leading-tight tracking-tight text-ink">
          <Link
            href={href}
            className="transition-colors duration-300 after:absolute after:inset-0 after:z-0 after:rounded-3xl group-hover:text-primary focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-primary focus-visible:after:ring-offset-2"
          >
            {item.name}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-on-surface-variant">{item.description}</p>

        <p className="mt-3 text-[12px] text-brown">{item.tags.join(' · ') || item.category}</p>

        <div className="flex-1" aria-hidden="true" />
        <div className="mt-4 flex items-center justify-between border-t border-outline-variant/60 pt-4">
          <p className="text-ink">
            {item.priceKnown === false ? (
              <span className="text-[14px] font-medium text-on-surface-variant">Price on request</span>
            ) : item.priceValue === 0 ? (
              <span className="text-[17px] font-semibold text-primary">Free entry</span>
            ) : (
              <>
                <span className="text-[12px] text-on-surface-variant">From </span>
                <span className="tabular text-[17px] font-semibold">{formatPrice(item)}</span>
                <span className="text-[13px] text-on-surface-variant"> {item.priceUnit}</span>
              </>
            )}
          </p>
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-low px-3 py-1.5 text-[13px] font-semibold text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
            {item.priceKnown === false || item.priceValue === 0 ? 'Explore' : 'Book'}
            <span className="material-symbols-outlined text-[17px] transition-transform duration-300 group-hover:translate-x-0.5">
              arrow_forward
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}
