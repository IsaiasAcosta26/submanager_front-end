import { http } from './http';
import { getServerIp } from '../ui/config';

/** ---------------- ME / SETUP ---------------- */
export const meApi = {
  setup: (accountId: number, params: { days?: number; notificationsLimit?: number; topCategories?: number } = {}) =>
    http.get('/me/setup', { params: { accountId, ...params } }),
};

/** ---------------- IMPORT -------------------- */
export const importApi = {
  sampleUrl: async () => {
    const ip = await getServerIp();
    return `http://${ip}:8080/api/v1/import/subscriptions/sample`;
  },
  upload: (file: { uri: string; name: string; type: string }, dryRun = false) => {
    const form = new FormData();
    // @ts-ignore RN FormData permite {uri,name,type}
    form.append('file', file as any);
    return http.post('/import/subscriptions', form, {
      params: { dryRun },
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

/** --------------- NOTIFICATIONS -------------- */
export const notificationsApi = {
  list: (accountId: number, opts: { status?: string; limit?: number } = {}) =>
    http.get('/notifications', { params: { accountId, ...opts } }),
  count: (accountId: number) => http.get('/notifications/count', { params: { accountId } }),
  markRead: (id: number) => http.patch(`/notifications/${id}/read`),
  markAllRead: (accountId: number) => http.patch('/notifications/read-all', null, { params: { accountId } }),
  markManyRead: (ids: number[]) => http.patch('/notifications/read', ids),
  deleteRead: (accountId: number) => http.delete('/notifications/read', { params: { accountId } }),
};

/** ---------------- SUBSCRIPTIONS ------------- */
export const subscriptionsApi = {
  search: (params: Record<string, any>) => http.get('/subscriptions', { params }),
  get: (id: number) => http.get(`/subscriptions/${id}`),
  create: (payload: any) => http.post('/subscriptions', payload),
  update: (id: number, payload: any) => http.put(`/subscriptions/${id}`, payload),
  remove: (id: number) => http.delete(`/subscriptions/${id}`),

  monthlyTotal: (accountId: number) => http.get(`/subscriptions/insights/${accountId}/monthly-total`),
  upcoming: (accountId: number, days = 14, status?: string) =>
    http.get(`/subscriptions/insights/${accountId}/upcoming`, { params: { days, ...(status ? { status } : {}) } }),
  suggestions: (accountId: number) => http.get(`/subscriptions/insights/${accountId}/suggestions`),
};

/** ---------------- PAYMENTS ------------------ */
export const paymentsApi = {
  list: (subscriptionId: number) => http.get('/payments', { params: { subscriptionId } }),
  mockCharge: (payload: {
    accountId: number;
    subscriptionId: number;
    success?: boolean;
    amount?: number | string;
    currency?: string;
    paidAt?: string;     // ISO opcional
    provider?: string;
    providerRef?: string;
  }) => http.post('/payments/mock/charge', payload),
};


/** --------------- DASHBOARD ------------------ */
export const dashboardApi = {
  get: (accountId: number, params: { days?: number; notificationsLimit?: number; topCategories?: number } = {}) =>
    http.get(`/dashboard/${accountId}`, { params }),
};

/** ---------------- CATEGORIES --------------- */
export const categoriesApi = {
  list: () => http.get('/categories'),
  get: (id: number) => http.get(`/categories/${id}`),
  create: (payload: { name: string; color?: string | null; description?: string | null }) =>
    http.post('/categories', payload),
  update: (id: number, payload: { name: string; color?: string | null; description?: string | null }) =>
    http.put(`/categories/${id}`, payload),
  remove: (id: number) => http.delete(`/categories/${id}`),
};

/** ---------------- TAGS ---------------- */
export const tagsApi = {
  list: () => http.get('/tags'),
  get: (id: number) => http.get(`/tags/${id}`),
  create: (payload: { name: string; color?: string | null }) =>
    http.post('/tags', payload),
  update: (id: number, payload: { name: string; color?: string | null }) =>
    http.put(`/tags/${id}`, payload),
  remove: (id: number) => http.delete(`/tags/${id}`),
};