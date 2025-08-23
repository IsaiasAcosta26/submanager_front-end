// src/api/client.ts
import { http } from './http';
import { getServerIp } from '../ui/config';

/** ---------------- ME / SETUP ---------------- */
export const meApi = {
  setup: (accountId: number, params: { days?: number; notificationsLimit?: number; topCategories?: number } = {}) =>
    http.get('/me/setup', { params: { accountId, ...params } }),
};

/** ---------------- IMPORT -------------------- */
export const importApi = {
  // URL absoluta al CSV de ejemplo
  sampleUrl: async () => {
    const ip = await getServerIp();
    return `http://${ip}:8080/api/v1/import/subscriptions/sample`;
  },
  // Subir CSV (multipart/form-data)
  upload: (file: { uri: string; name: string; type: string }, dryRun = false) => {
    const form = new FormData();
    // @ts-ignore - RN FormData permite {uri,name,type}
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
  monthlyTotal: (accountId: number) => http.get(`/subscriptions/insights/${accountId}/monthly-total`),
  upcoming: (accountId: number, days = 14, status?: string) =>
    http.get(`/subscriptions/insights/${accountId}/upcoming`, { params: { days, ...(status ? { status } : {}) } }),
  suggestions: (accountId: number) => http.get(`/subscriptions/insights/${accountId}/suggestions`),
  
};

/** --------------- DASHBOARD (ya lo tenías) --- */
export const dashboardApi = {
  get: (accountId: number, params: { days?: number; notificationsLimit?: number; topCategories?: number } = {}) =>
    http.get(`/dashboard/${accountId}`, { params }),
};
