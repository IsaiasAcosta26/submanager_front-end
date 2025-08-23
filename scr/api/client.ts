import { http } from './http';
import type { DashboardDto } from './models';

export type GetDashboardOpts = {
  days?: number;
  notificationsLimit?: number;
  topCategories?: number;
};

/** ÚNICO punto de acceso al BE del dashboard (contrato estable) */
export const dashboardApi = {
  get: (accountId: number, opts: GetDashboardOpts = {}) =>
    http.get<DashboardDto>(`/dashboard/${accountId}`, { params: opts }),
};
