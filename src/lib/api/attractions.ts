import { apiClient } from './client';

export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: Pagination;
}

export interface ApiAttraction {
  id: string;
  operator_id: string | null;
  name: string;
  slug: string;
  short_description: string | null;
  region: string;
  location: string | null;
  district: string | null;
  description: string;
  category: string;
  gps_latitude: number | null;
  gps_longitude: number | null;
  opening_hours: string | null;
  entry_fee_ghs: number | null;
  is_available: boolean;
  images: string[];
  amenities: string[];
  includes: string[];
  excludes: string[];
  cancellation_policy: string | null;
  special_requirements: string | null;
  is_offline_available: boolean;
  metadata: Record<string, unknown>;
  approval_status: string;
  status: string;
  activities: Array<{ id: string; name: string; description?: string | null; price_ghs?: number | null }>;
  created_at: string;
  updated_at: string;
}

export interface AttractionFilters {
  region?: string;
  category?: string;
  search?: string;
  is_available?: boolean;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}

function buildQuery(filters: AttractionFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const attractionsApi = {
  list: (filters: AttractionFilters = {}, signal?: AbortSignal) =>
    apiClient.get<PaginatedResponse<ApiAttraction>>(`/attractions${buildQuery(filters)}`, { signal }),

  getById: (id: string, token?: string, signal?: AbortSignal) =>
    apiClient.get<ApiAttraction>(`/attractions/${encodeURIComponent(id)}`, { token, signal }),
};
