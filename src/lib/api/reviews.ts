import { apiClient } from './client';
import type { PaginatedResponse } from './attractions';

export interface ApiReview {
  id: string;
  reviewer_id: string;
  attraction_id: string | null;
  booking_id: string | null;
  rating: number;
  comment: string | null;
  target_type: string;
  is_verified_booking: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateReviewRequest {
  attraction_id: string;
  booking_id?: string | null;
  rating: number;
  comment?: string | null;
}

export const reviewsApi = {
  listForAttraction: (attractionId: string, signal?: AbortSignal) =>
    apiClient.get<PaginatedResponse<ApiReview>>(
      `/reviews/?attraction_id=${encodeURIComponent(attractionId)}&page=1&per_page=100`,
      { signal },
    ),

  createReview: (token: string, body: CreateReviewRequest) =>
    apiClient.post<ApiReview>('/reviews/', body, { token }),
};
