import { apiClient } from './client';

export interface Pagination {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface Paginated<T> {
  items: T[];
  pagination: Pagination;
}

export interface AdminUserSummary {
  id: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  email?: string;
  phone_number?: string;
  role: string;
  is_active: boolean;
  is_verified: boolean;
  avatar_url?: string | null;
  identity_verification_status?: string | null;
  account_review_status?: string | null;
  [key: string]: unknown;
}

export interface Permission {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  module: string;
  is_active: boolean;
  created_at: string;
}

export interface Role {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  is_admin_role: boolean;
  is_system_role: boolean;
  is_active: boolean;
  created_at: string;
  permissions: Permission[];
}

export interface IdentityVerification {
  [key: string]: unknown;
  identity_verification_status?: string;
  account_review_status?: string;
  inquiry_status?: string;
  verification_status?: string;
  verifications?: unknown[];
  checks?: unknown[];
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  resource_type?: string | null;
  resource_id?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  details?: Record<string, unknown>;
  changes?: Record<string, unknown>;
  created_at?: string | null;
}

function queryString(params: Record<string, string | number | boolean | undefined | null>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const result = search.toString();
  return result ? `?${result}` : '';
}

export const adminApi = {
  searchUsers(token: string, filters: {
    page?: number;
    per_page?: number;
    name?: string;
    role?: string;
    is_active?: boolean;
    email?: string;
    phone_number?: string;
    last_login?: string;
  } = {}) {
    return apiClient.get<Paginated<AdminUserSummary>>(
      `/admin/users${queryString(filters)}`,
      { token },
    );
  },
  getUser(token: string, userId: string) {
    return apiClient.get<AdminUserSummary & { [key: string]: unknown }>(
      `/admin/users/${encodeURIComponent(userId)}`,
      { token },
    );
  },
  updateUser(token: string, userId: string, body: { is_active?: boolean; is_verified?: boolean }) {
    return apiClient.patch<AdminUserSummary>(
      `/admin/users/${encodeURIComponent(userId)}`,
      body,
      { token },
    );
  },
  updateUserRole(token: string, userId: string, role: string) {
    return apiClient.patch<AdminUserSummary>(
      `/admin/users/${encodeURIComponent(userId)}/role`,
      { role },
      { token },
    );
  },
  updateOperatorVerification(token: string, userId: string, isVerified: boolean) {
    return apiClient.patch<AdminUserSummary>(
      `/admin/operators/${encodeURIComponent(userId)}/verification`,
      { is_verified: isVerified },
      { token },
    );
  },
  providerReviewQueue(token: string, filters: { role?: string; page?: number; per_page?: number } = {}) {
    return apiClient.get<Paginated<AdminUserSummary>>(
      `/admin/provider-review-queue${queryString(filters)}`,
      { token },
    );
  },
  getIdentityVerification(token: string, userId: string) {
    return apiClient.get<IdentityVerification>(
      `/admin/users/${encodeURIComponent(userId)}/identity-verification`,
      { token },
    );
  },
  accountReview(token: string, userId: string, decision: 'approved' | 'declined', notes?: string) {
    return apiClient.patch<AdminUserSummary>(
      `/admin/users/${encodeURIComponent(userId)}/account-review`,
      { decision, notes: notes?.trim() || null },
      { token },
    );
  },
  auditLogs(token: string, filters: {
    page?: number;
    per_page?: number;
    user_id?: string;
    action?: string;
    resource_type?: string;
    resource_id?: string;
  } = {}) {
    return apiClient.get<Paginated<AuditLog>>(
      `/admin/audit-logs${queryString(filters)}`,
      { token },
    );
  },
  roles(token: string) {
    return apiClient.get<Role[]>('/roles', { token });
  },
  allPermissions(token: string) {
    return apiClient.get<Permission[]>('/roles/permissions/all', { token });
  },
  updateRole(token: string, roleId: string, body: { name?: string; description?: string | null; permission_ids?: string[]; is_active?: boolean }) {
    return apiClient.patch<Role>(`/roles/${encodeURIComponent(roleId)}`, body, { token });
  },
  approveAttraction(token: string, attractionId: string, approvalStatus: 'approved' | 'declined' | 'suspended') {
    return apiClient.patch<unknown>(
      `/attractions/${encodeURIComponent(attractionId)}/approval`,
      { approval_status: approvalStatus },
      { token },
    );
  },
};
