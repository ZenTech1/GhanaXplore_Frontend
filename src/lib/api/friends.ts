import { apiClient } from './client';

export type FriendshipStatus = 'pending' | 'accepted' | 'rejected' | 'blocked';

export interface FriendshipResponse {
  id: string;
  requester_id: string;
  recipient_id: string;
  status: FriendshipStatus;
  created_at: string;
  updated_at: string;
  responded_at: string | null;
  requester_name?: string | null;
  recipient_name?: string | null;
  requester_avatar_url?: string | null;
  recipient_avatar_url?: string | null;
}

export const friendsApi = {
  sendRequest: (token: string, recipientId: string) =>
    apiClient.post<FriendshipResponse>('/friendships', { recipient_id: recipientId }, { token }),

  listRequests: (token: string) =>
    apiClient.get<FriendshipResponse[]>('/friendships/requests', { token }),

  listFriends: (token: string) =>
    apiClient.get<FriendshipResponse[]>('/friendships/friends', { token }),

  respond: (token: string, friendshipId: string, status: FriendshipStatus) =>
    apiClient.put<FriendshipResponse>(`/friendships/${encodeURIComponent(friendshipId)}`, { status }, { token }),

  updateStatus: (token: string, statusUrls: string[]) =>
    apiClient.post<{ status_urls: string[]; expires_at: string | null }>('/friendships/status', statusUrls, { token }),
};
