import { apiClient } from './client';
import type { PaginatedResponse } from './attractions';

export interface Favorite {
  id: string;
  user_id: string;
  attraction_id: string;
  created_at: string;
}

export const favoritesApi = {
  list: (token: string, page = 1, perPage = 100) =>
    apiClient.get<PaginatedResponse<Favorite>>(`/favorites/?page=${page}&per_page=${perPage}`, { token }),

  add: (attractionId: string, token: string) =>
    apiClient.post<Favorite>('/favorites/', { attraction_id: attractionId }, { token }),

  remove: (favoriteId: string, token: string) =>
    apiClient.delete<void>(`/favorites/${encodeURIComponent(favoriteId)}`, { token }),
};
