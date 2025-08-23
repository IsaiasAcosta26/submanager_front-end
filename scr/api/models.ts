// src/api/models.ts

// ======== Tipos UI (internos del front) ========
export type TopCategoryUI = { name: string; amount: number };
export type MonthlyPointUI = { label: string; amount: number };

export type NotificationUI = {
  id: number;
  title?: string;
  message?: string;
  createdAt?: string; // ISO
  dueDate?: string;   // ISO
  status?: 'PENDING' | 'READ' | string;
  type?: string;
};

export type DashboardUI = {
  total: number;                        // viene de monthlyTotal
  topCategories: TopCategoryUI[];       // mapeo de CategorySlice
  monthlySpend: MonthlyPointUI[];       // tu DTO no trae serie -> vacío
  notifications: NotificationUI[];      // NotificationItem embebido
};

// ======== Tipo que representa TU backend (para que el import funcione) ========
export type DashboardDto = {
  monthlyTotal: number | string | null;
  topCategories?: {
    categoryId: number;
    categoryName: string;
    totalMonthly: number | string;
  }[];
  upcomingRenewals?: {
    id: number;
    name: string;
    provider: string;
    nextRenewalDate: string; // LocalDate
    price: number | string;
    currency: string;
    billingCycle: string;
    status: string;
  }[];
  notifications?: {
    id: number;
    type?: string;
    title?: string;
    message?: string;
    dueDate?: string;    // LocalDate
    createdAt?: string;  // Instant
    status?: 'PENDING' | 'READ' | string; // por si viene
  }[];
};

// ======== Helpers ========
const num = (v: any) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return Number.isFinite(n) ? Number(n) : 0;
};

// ======== Mapeos desde tu backend ========

/** Mapea tu DashboardDto real al modelo que consumen las pantallas */
export function mapDashboardToUI(api: DashboardDto): DashboardUI {
  const topCategories: TopCategoryUI[] = Array.isArray(api?.topCategories)
    ? api.topCategories.map((c: any) => ({
        name: c?.categoryName ?? 'N/A',
        amount: num(c?.totalMonthly),
      }))
    : [];

  const notifications: NotificationUI[] = Array.isArray(api?.notifications)
    ? api.notifications.map((n: any) => ({
        id: Number(n?.id ?? 0),
        title: n?.title ?? undefined,
        message: n?.message ?? undefined,
        createdAt: n?.createdAt ?? undefined,
        dueDate: n?.dueDate ?? undefined,
        type: n?.type ?? undefined,
        status: n?.status ?? undefined,
      }))
    : [];

  return {
    total: num(api?.monthlyTotal),
    topCategories,
    monthlySpend: [], // no hay serie mensual en tu DTO actual
    notifications,
  };
}

/** ImportSubscriptionsResultDto -> resumen amigable */
export function summarizeImportResult(res: any) {
  const totalRows = Number(res?.totalRows ?? 0);
  const imported  = Number(res?.imported ?? 0);
  const failed    = Number(res?.failed ?? 0);
  const errors    = Array.isArray(res?.errors) ? res.errors : [];
  return { totalRows, imported, failed, errors };
}
