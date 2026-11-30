import { apiClient } from './client';

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  is_first_time: boolean;
  user_id: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone_number?: string;
  account_type: 'tourist' | 'operator' | 'guide' | 'community_host' | 'investor';
}

export interface RegisterResponse {
  message: string;
  role: string;
  is_verified: boolean;
  email_verified: boolean;
  requires_review: boolean;
  identity_verification_url: string | null;
  identity_verification_status: string;
  account_review_status: string;
}

export interface CurrentUser {
  id: string;
  email: string;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  phone_number: string | null;
  role: string;
  role_id: string | null;
  is_active: boolean;
  is_verified: boolean;
  email_verified: boolean;
  identity_verification_status: string;
  account_review_status: string;
  last_login: string | null;
  avatar_url: string | null;
}

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResponse>('/auth/login', { email, password }),

  register: (request: RegisterRequest) =>
    apiClient.post<RegisterResponse>('/auth/register', request),

  me: (token: string) => apiClient.get<CurrentUser>('/users/me', { token }),

  logout: (token: string) => apiClient.post<{ message: string }>('/auth/logout', undefined, { token }),

  requestPasswordReset: (email: string) =>
    apiClient.post<{ message: string; expires_in_minutes: number }>('/password/forgot', { email }),

  verifyPasswordResetCode: (email: string, code: string) =>
    apiClient.post<{ token: string; message: string }>('/password/verify-code', { email, code }),

  resetPassword: (token: string, newPassword: string) =>
    apiClient.post<{ message: string }>('/password/reset', { token, new_password: newPassword }),

  changePassword: (token: string, oldPassword: string, newPassword: string) =>
    apiClient.post<{ message: string }>('/password/change', { old_password: oldPassword, new_password: newPassword }, { token }),

  verifyEmail: (token: string) =>
    apiClient.post<{ message: string }>(`/email-verification/verify/${encodeURIComponent(token)}`),

  resendEmailVerification: (email: string) =>
    apiClient.post<{ message: string }>(`/email-verification/resend?email=${encodeURIComponent(email)}`),
};
