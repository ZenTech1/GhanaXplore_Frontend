import { apiClient } from './client';
import type { PaginatedResponse } from './attractions';
import type { OperatorProfile } from './operator';

export interface TouristProfile {
  id: string;
  user_id: string;
  preferred_language: string | null;
  nationality: string | null;
  home_region: string | null;
  bio: string | null;
  interests: string[];
  travel_preferences: string[];
  accessibility_needs: string[];
  avatar_url: string | null;
  status_urls: string[];
  status_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  avatar_url: string | null;
}

export const profilesApi = {
  getTouristProfile: (token: string) =>
    apiClient.get<TouristProfile>('/profiles/me/tourist', { token }),

  updateTouristProfile: (token: string, body: Partial<TouristProfile>) =>
    apiClient.put<TouristProfile>('/profiles/me/tourist', body, { token }),

  getOperatorProfile: (token: string) =>
    apiClient.get<OperatorProfile>('/profiles/me/operator', { token }),

  updateOperatorProfile: (token: string, body: Partial<OperatorProfile>) =>
    apiClient.put<OperatorProfile>('/profiles/me/operator', body, { token }),

  listUsers: (token: string, params: { skip?: number; limit?: number; search?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.skip !== undefined) query.set('skip', String(params.skip));
    if (params.limit !== undefined) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    const qs = query.toString();
    return apiClient.get<PaginatedResponse<PublicUser>>(`/profiles/users${qs ? `?${qs}` : ''}`, { token });
  },

  getUser: (token: string, userId: string) =>
    apiClient.get<PublicUser>(`/profiles/users/${encodeURIComponent(userId)}`, { token }),
};
