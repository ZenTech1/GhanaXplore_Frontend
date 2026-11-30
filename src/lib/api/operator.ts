import { apiClient } from './client';
import type { PaginatedResponse } from './attractions';

export type IdentityStatus = 'not_started' | 'in_progress' | 'review' | 'approved' | 'failed';
export type AccountReviewStatus = 'pending' | 'approved' | 'declined' | 'not_required';

export interface UserResponse {
  id: string;
  email: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone_number: string | null;
  role: string;
  is_verified: boolean;
  email_verified: boolean;
  identity_verification_status: IdentityStatus | string;
  account_review_status: AccountReviewStatus | string;
  avatar_url: string | null;
}

export interface OperatorProfile {
  id: string;
  user_id: string;
  business_name: string | null;
  business_description: string | null;
  region: string | null;
  district: string | null;
  website: string | null;
  license_number: string | null;
  registration_number: string | null;
  is_public: boolean;
  logo_url: string | null;
  banner_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  accent_color: string | null;
  social_links: Record<string, unknown>;
  featured_attraction_ids: string[];
  featured_package_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface IdentityVerification {
  identity_verification_status: IdentityStatus | string;
  account_review_status: AccountReviewStatus | string;
  verification_url: string | null;
  inquiry_id: string | null;
}

export interface OperatorAttraction {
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
  approval_status: 'pending' | 'approved' | 'declined' | 'suspended';
  status: 'active' | 'inactive' | 'pending_approval';
  activities: unknown[];
  created_at: string;
  updated_at: string;
}

export interface AttractionCreateRequest {
  name: string;
  slug: string;
  region: string;
  description: string;
  category: string;
  short_description?: string;
  location?: string;
  district?: string;
  gps_latitude?: number;
  gps_longitude?: number;
  opening_hours?: string;
  entry_fee_ghs?: number;
  is_available?: boolean;
  images?: string[];
  amenities?: string[];
  includes?: string[];
  excludes?: string[];
  cancellation_policy?: string;
  special_requirements?: string;
  is_offline_available?: boolean;
  metadata?: Record<string, unknown>;
  activities?: unknown[];
}

export type AttractionUpdateRequest = Partial<AttractionCreateRequest> & { status?: 'active' | 'inactive' | 'pending_approval' };

export interface Schedule {
  id: string;
  attraction_id: string;
  day_of_week: number;
  open_time: string;
  close_time: string;
  is_open: boolean;
  max_bookings_per_slot: number;
  created_at: string;
  updated_at: string;
}

export interface TimeSlot {
  id: string;
  attraction_id: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ManagedBooking {
  id: string;
  tourist_id: string;
  attraction_id: string | null;
  time_slot_id: string | null;
  booking_reference: string;
  visit_date: string;
  party_size: number;
  total_amount_ghs: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  qr_code_token: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentRecord {
  id?: string;
  booking_id?: string;
  reference?: string;
  amount_ghs?: number | string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  created_at?: string;
  updated_at?: string;
}

function query(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'https://ghanxplore-server.onrender.com/api/v1'
).replace(/\/+$/, '');

async function putOperatorProfile<T>(token: string, body: Partial<OperatorProfile>): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/profiles/me/operator`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    let detail = `Request failed with ${response.status}`;
    try {
      const body = await response.json() as { detail?: unknown; message?: unknown };
      if (typeof body.detail === 'string') detail = body.detail;
      else if (typeof body.message === 'string') detail = body.message;
    } catch {
      // Keep the status-based fallback.
    }
    throw new Error(detail);
  }
  return response.json() as Promise<T>;
}

export const operatorApi = {
  me: (token: string) => apiClient.get<UserResponse>('/users/me', { token }),
  updateMe: (token: string, body: { first_name?: string; middle_name?: string | null; last_name?: string; phone_number?: string }) =>
    apiClient.patch<UserResponse>('/users/update', body, { token }),

  getProfile: (token: string) => apiClient.get<OperatorProfile>('/profiles/me/operator', { token }),
  updateProfile: (token: string, body: Partial<OperatorProfile>) =>
    putOperatorProfile<OperatorProfile>(token, body),

  startIdentity: (token: string, ghanaCardNumber?: string) =>
    apiClient.post<IdentityVerification & { message?: string }>(
      '/identity-verification/start',
      ghanaCardNumber ? { ghana_card_number: ghanaCardNumber } : undefined,
      { token },
    ),
  getIdentity: (token: string) =>
    apiClient.get<IdentityVerification>('/identity-verification/me', { token }),

  listMyAttractions: (token: string, params: Record<string, string | number | boolean | undefined> = {}) =>
    apiClient.get<PaginatedResponse<OperatorAttraction>>(`/attractions/me${query(params)}`, { token }),
  getAttraction: (id: string, token: string) =>
    apiClient.get<OperatorAttraction>(`/attractions/${encodeURIComponent(id)}`, { token }),
  createAttraction: (token: string, body: AttractionCreateRequest) =>
    apiClient.post<OperatorAttraction>('/attractions/', body, { token }),
  updateAttraction: (token: string, id: string, body: AttractionUpdateRequest) =>
    apiClient.patch<OperatorAttraction>(`/attractions/${encodeURIComponent(id)}`, body, { token }),
  deleteAttraction: (token: string, id: string) =>
    apiClient.delete<void>(`/attractions/${encodeURIComponent(id)}`, { token }),

  listSchedules: (attractionId: string, token?: string, page = 1, perPage = 20) =>
    apiClient.get<PaginatedResponse<Schedule>>(`/schedules/${query({ attraction_id: attractionId, page, per_page: perPage })}`, { token }),
  createSchedule: (token: string, body: { attraction_id: string; day_of_week: number; open_time: string; close_time: string; is_open: boolean; max_bookings_per_slot: number }) =>
    apiClient.post<Schedule>('/schedules/', body, { token }),
  updateSchedule: (token: string, id: string, body: Partial<{ day_of_week: number; open_time: string; close_time: string; is_open: boolean; max_bookings_per_slot: number }>) =>
    apiClient.patch<Schedule>(`/schedules/${encodeURIComponent(id)}`, body, { token }),
  deleteSchedule: (token: string, id: string) =>
    apiClient.delete<void>(`/schedules/${encodeURIComponent(id)}`, { token }),

  listTimeSlots: (attractionId: string, token?: string, page = 1, perPage = 20) =>
    apiClient.get<PaginatedResponse<TimeSlot>>(`/time-slots/${query({ attraction_id: attractionId, page, per_page: perPage })}`, { token }),
  createTimeSlot: (token: string, body: { attraction_id: string; start_time: string; end_time: string; max_capacity: number; is_active: boolean }) =>
    apiClient.post<TimeSlot>('/time-slots/', body, { token }),
  updateTimeSlot: (token: string, id: string, body: Partial<{ start_time: string; end_time: string; max_capacity: number; is_active: boolean }>) =>
    apiClient.patch<TimeSlot>(`/time-slots/${encodeURIComponent(id)}`, body, { token }),
  deleteTimeSlot: (token: string, id: string) =>
    apiClient.delete<void>(`/time-slots/${encodeURIComponent(id)}`, { token }),

  listManagedBookings: (token: string, params: Record<string, string | number | undefined> = {}) =>
    apiClient.get<PaginatedResponse<ManagedBooking>>(`/bookings/managed${query(params)}`, { token }),
  confirmBooking: (token: string, id: string) =>
    apiClient.patch<ManagedBooking>(`/bookings/${encodeURIComponent(id)}/confirm`, undefined, { token }),

  operatorPaymentHistory: (token: string, params: Record<string, string | number | undefined> = {}) =>
    apiClient.get<PaginatedResponse<PaymentRecord>>(`/payments/operator/history${query(params)}`, { token }),
};
