import { apiClient } from './client';

export interface NotificationResponse {
  id: string;
  type: string;
  priority: string;
  title: string;
  message: string;
  resource_type: string | null;
  resource_id: string | null;
  action_url: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export const notificationsApi = {
  list: (token: string, unreadOnly = false) =>
    apiClient.get<NotificationResponse[]>(`/notifications?unread_only=${unreadOnly}`, { token }),

  unreadCount: (token: string) =>
    apiClient.get<{ unread_count: number }>('/notifications/unread-count', { token }),

  markRead: (token: string, notificationIds: string[]) =>
    apiClient.post<void>('/notifications/mark-read', { notification_ids: notificationIds }, { token }),

  markAllRead: (token: string) =>
    apiClient.post<void>('/notifications/mark-all-read', undefined, { token }),
};
