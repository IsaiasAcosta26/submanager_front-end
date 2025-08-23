// src/api/models.ts

// ========= Tipos UI que consume el front =========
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

export type UpcomingItemUI = {
  id: number;
  name: string;
  provider?: string;
  nextRenewalDate?: string; // ISO (LocalDate)
  price?: number;
  currency?: string;
  billingCycle?: string;
  status?: string;
};

export type DashboardUI = {
  total: number;                        // de monthlyTotal
  topCategories: TopCategoryUI[];       // mapeo de CategorySlice
  monthlySpend: MonthlyPointUI[];       // (por ahora vacío)
  notifications: NotificationUI[];      // NotificationItem embebido
  upcoming: UpcomingItemUI[];           // NUEVO: upcomingRenewals
  // compat con código legado si hiciera falta
  summary?: { totalSpend: number };
};

// ========= Tipos según TU backend (DTOs) =========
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
    status?: 'PENDING' | 'READ' | string;
  }[];
};

// ========= Helpers =========
const num = (v: any) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return Number.isFinite(n) ? Number(n) : 0;
};

// ========= Mapeos =========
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

  const upcoming: UpcomingItemUI[] = Array.isArray(api?.upcomingRenewals)
    ? api.upcomingRenewals.map((u: any) => ({
        id: Number(u?.id ?? 0),
        name: u?.name ?? u?.provider ?? 'N/A',
        provider: u?.provider ?? undefined,
        nextRenewalDate: u?.nextRenewalDate ?? undefined,
        price: num(u?.price),
        currency: u?.currency ?? undefined,
        billingCycle: u?.billingCycle ?? undefined,
        status: u?.status ?? undefined,
      }))
    : [];

  const total = num(api?.monthlyTotal);

  return {
    total,
    topCategories,
    monthlySpend: [],              // aún no hay serie mensual del backend
    notifications,
    upcoming,
    summary: { totalSpend: total }, // compat si algo antiguo lo usara
  };
}

// (si ya tenías otras funciones como summarizeImportResult, déjalas tal cual)
export type ImportSubscriptionsResultDto = {
  totalRows: number;
  imported: number;
  failed: number;
  errors?: Array<{
    row?: number;         // algunas implementaciones usan "row"
    lineNumber?: number;  // otras "lineNumber"
    message?: string;
  }>;
};

/**
 * Normaliza la respuesta del backend de importación para que la
 * pantalla de Ajustes pueda mostrar totales y ejemplos de error.
 */
export function summarizeImportResult(raw: any): ImportSubscriptionsResultDto {
  const totalRows = Number(raw?.totalRows ?? 0);
  const imported  = Number(raw?.imported  ?? 0);
  const failed    = Number(raw?.failed    ?? 0);
  const errors    = Array.isArray(raw?.errors) ? raw.errors : [];

  return { totalRows, imported, failed, errors };
}