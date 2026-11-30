import { apiClient } from './client';

export interface MessageResponse {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface ConversationResponse {
  id: string;
  participant1_id: string;
  participant2_id: string;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
  participant1_name?: string | null;
  participant2_name?: string | null;
  participant1_avatar_url?: string | null;
  participant2_avatar_url?: string | null;
  messages?: MessageResponse[];
}

export const chatApi = {
  getOrCreateConversation: (token: string, userId: string) =>
    apiClient.post<ConversationResponse>(`/chat/conversations/${encodeURIComponent(userId)}`, undefined, { token }),

  listConversations: (token: string) =>
    apiClient.get<ConversationResponse[]>('/chat/conversations', { token }),

  sendMessage: (token: string, conversationId: string, content: string) =>
    apiClient.post<MessageResponse>('/chat/messages', { conversation_id: conversationId, content }, { token }),

  listMessages: (token: string, conversationId: string, limit = 50, offset = 0) =>
    apiClient.get<MessageResponse[]>(
      `/chat/conversations/${encodeURIComponent(conversationId)}/messages?limit=${limit}&offset=${offset}`,
      { token },
    ),
};
