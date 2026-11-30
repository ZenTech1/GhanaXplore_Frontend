import { apiClient } from './client';
import type { PaginatedResponse } from './attractions';

export type ApiBookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

export interface ApiBooking {
  id: string;
  tourist_id: string;
  attraction_id: string | null;
  time_slot_id: string | null;
  booking_reference: string;
  visit_date: string;
  party_size: number;
  total_amount_ghs: number;
  status: ApiBookingStatus;
  qr_code_token: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateBookingRequest {
  attraction_id: string;
  time_slot_id?: string;
  visit_date: string;
  party_size: number;
  total_amount_ghs?: number;
  notes?: string;
}

export interface UpdateBookingRequest {
  notes?: string;
  party_size?: number;
  time_slot_id?: string;
  visit_date?: string;
}

export const bookingsApi = {
  list: (token: string, page = 1, perPage = 100) =>
    apiClient.get<PaginatedResponse<ApiBooking>>(`/bookings/?page=${page}&per_page=${perPage}`, { token }),

  get: (bookingId: string, token: string) =>
    apiClient.get<ApiBooking>(`/bookings/${encodeURIComponent(bookingId)}`, { token }),

  create: (request: CreateBookingRequest, token: string) =>
    apiClient.post<ApiBooking>('/bookings/', request, { token }),

  update: (bookingId: string, body: UpdateBookingRequest, token: string) =>
    apiClient.patch<ApiBooking>(`/bookings/${encodeURIComponent(bookingId)}`, body, { token }),

  cancel: (bookingId: string, token: string) =>
    apiClient.patch<ApiBooking>(`/bookings/${encodeURIComponent(bookingId)}/cancel`, undefined, { token }),
};

export interface PaymentInitiation {
  payment_id: string;
  authorization_url: string;
  reference: string;
  access_code: string;
  amount_ghs: string;
  status: 'pending';
}

export interface PaymentRecord {
  id?: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  booking_id?: string;
  reference?: string;
  amount_ghs?: number | string;
  created_at?: string;
  updated_at?: string;
}

export const paymentsApi = {
  initiate: (bookingId: string, callbackUrl: string, token: string) => {
    const query = new URLSearchParams({ callback_url: callbackUrl });
    return apiClient.post<PaymentInitiation>(
      `/payments/bookings/${encodeURIComponent(bookingId)}/initiate?${query.toString()}`,
      undefined,
      { token },
    );
  },

  verify: (bookingId: string, token: string) =>
    apiClient.get<PaymentRecord>(`/payments/bookings/${encodeURIComponent(bookingId)}/verify`, { token }),

  getRecord: (bookingId: string, token: string) =>
    apiClient.get<PaymentRecord>(`/payments/bookings/${encodeURIComponent(bookingId)}`, { token }),

  refund: (bookingId: string, token: string, reason?: string) =>
    apiClient.post<PaymentRecord>(
      `/payments/bookings/${encodeURIComponent(bookingId)}/refund`,
      reason ? { reason } : {},
      { token },
    ),

  history: (token: string, params: { status?: string; page?: number; per_page?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.page !== undefined) query.set('page', String(params.page));
    if (params.per_page !== undefined) query.set('per_page', String(params.per_page));
    const qs = query.toString();
    return apiClient.get<PaginatedResponse<PaymentRecord>>(`/payments/history${qs ? `?${qs}` : ''}`, { token });
  },
};
