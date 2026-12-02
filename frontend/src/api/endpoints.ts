import { apiDownload, apiRequest } from './client';
import type {
  AnalyticsOverview,
  CategorySpend,
  Expense,
  Group,
  GroupBalances,
  GroupSpend,
  NotificationItem,
  PaginatedExpenses,
  Receipt,
  Settlement,
  TokenResponse,
  TrendPoint,
  User,
} from '@/types';

export const authApi = {
  register: (data: { name: string; email: string; password: string; currency?: string }) =>
    apiRequest<TokenResponse>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    apiRequest<TokenResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => apiRequest<{ message: string }>('/auth/logout', { method: 'POST' }),
  me: () => apiRequest<User>('/auth/me'),
  forgotPassword: (email: string) =>
    apiRequest<{ message: string; email_configured: boolean }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, new_password: string) =>
    apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, new_password }),
    }),
};

export const usersApi = {
  updateProfile: (data: Partial<Pick<User, 'name' | 'email' | 'avatar_url' | 'currency' | 'theme' | 'date_format'>>) =>
    apiRequest<User>('/users/me', { method: 'PATCH', body: JSON.stringify(data) }),
  changePassword: (data: { current_password: string; new_password: string }) =>
    apiRequest<{ message: string }>('/users/me/change-password', { method: 'POST', body: JSON.stringify(data) }),
  deleteAccount: () => apiRequest<{ message: string }>('/users/me', { method: 'DELETE' }),
};

export const groupsApi = {
  list: () => apiRequest<Group[]>('/groups'),
  get: (id: number) => apiRequest<Group>(`/groups/${id}`),
  create: (data: { name: string; description?: string; category: string; avatar_url?: string }) =>
    apiRequest<Group>('/groups', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<{ name: string; description: string; category: string; avatar_url: string }>) =>
    apiRequest<Group>(`/groups/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: number) => apiRequest<{ message: string }>(`/groups/${id}`, { method: 'DELETE' }),
  addMember: (groupId: number, email: string, role: 'admin' | 'member' = 'member') =>
    apiRequest<Group>(`/groups/${groupId}/members`, { method: 'POST', body: JSON.stringify({ email, role }) }),
  removeMember: (groupId: number, userId: number) =>
    apiRequest<Group>(`/groups/${groupId}/members/${userId}`, { method: 'DELETE' }),
  joinByCode: (invite_code: string) =>
    apiRequest<Group>('/groups/join', { method: 'POST', body: JSON.stringify({ invite_code }) }),
  balances: (groupId: number) => apiRequest<GroupBalances>(`/groups/${groupId}/balances`),
};

export const expensesApi = {
  list: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<PaginatedExpenses>(`/expenses${suffix}`);
  },
  get: (id: number) => apiRequest<Expense>(`/expenses/${id}`),
  create: (data: Record<string, unknown>) =>
    apiRequest<Expense>('/expenses', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Record<string, unknown>) =>
    apiRequest<Expense>(`/expenses/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  remove: (id: number) => apiRequest<{ message: string }>(`/expenses/${id}`, { method: 'DELETE' }),
};

export const settlementsApi = {
  history: (params: { group_id?: number; status?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.group_id) qs.set('group_id', String(params.group_id));
    if (params.status) qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<Settlement[]>(`/settlements/history${suffix}`);
  },
  create: (data: {
    group_id: number;
    payer_id: number;
    receiver_id: number;
    amount: number;
    currency?: string;
    payment_method: string;
    notes?: string;
  }) => apiRequest<Settlement>('/settlements', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: { status: string; payment_method?: string; notes?: string }) =>
    apiRequest<Settlement>(`/settlements/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
};

export const receiptsApi = {
  upload: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<Receipt>('/receipts/upload', { method: 'POST', body: fd });
  },
  process: (id: number) => apiRequest<Receipt>(`/receipts/${id}/process`, { method: 'POST' }),
  get: (id: number) => apiRequest<Receipt>(`/receipts/${id}`),
};

export const analyticsApi = {
  overview: () => apiRequest<AnalyticsOverview>('/analytics/overview'),
  categories: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<CategorySpend[]>(`/analytics/categories${suffix}`);
  },
  trends: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<TrendPoint[]>(`/analytics/trends${suffix}`);
  },
  groups: () => apiRequest<GroupSpend[]>('/analytics/groups'),
};

export const reportsApi = {
  downloadExpenses: (format: 'csv' | 'pdf', params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams({ format });
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return apiDownload(`/reports/expenses?${qs.toString()}`, `splitwisex-expenses.${format}`);
  },
  downloadSettlements: (groupId?: number) => {
    const qs = groupId ? `?group_id=${groupId}` : '';
    return apiDownload(`/reports/settlements${qs}`, 'splitwisex-settlements.csv');
  },
};

export const notificationsApi = {
  list: () => apiRequest<NotificationItem[]>('/notifications'),
  markRead: (id: number) => apiRequest<{ message: string }>(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest<{ message: string }>('/notifications/read-all', { method: 'POST' }),
};
