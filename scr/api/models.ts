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
  total: number;
  topCategories: TopCategoryUI[];
  monthlySpend: MonthlyPointUI[];      // ← AQUÍ se llenará si el backend lo envía
  notifications: NotificationUI[];
  upcoming: UpcomingItemUI[];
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
  // ← NUEVO (opcional): si el backend lo expone
  monthlySpend?: { label: string; amount: number | string }[]; 
  // (si prefieres otro nombre en el backend como "monthlyTrend" o "series",
  //  lo mapeo abajo de forma tolerante)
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

  // ← NUEVO: serie mensual tolerante a distintos nombres de campos
  const rawSeries: any[] =
    (Array.isArray((api as any)?.monthlySpend) && (api as any).monthlySpend) ||
    (Array.isArray((api as any)?.monthlyTrend) && (api as any).monthlyTrend) ||
    (Array.isArray((api as any)?.series) && (api as any).series) ||
    [];

  const monthlySpend: MonthlyPointUI[] = Array.isArray(rawSeries)
    ? rawSeries
        .map((p: any) => ({
          label: String(p?.label ?? p?.month ?? ''),
          amount: num(p?.amount ?? p?.total),
        }))
        .filter((pt) => pt.label.length > 0)
    : [];

  return {
    total,
    topCategories,
    monthlySpend,                  // ← ahora sí se rellena si el backend lo manda
    notifications,
    upcoming,
    summary: { totalSpend: total },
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

/* =========================================================
   ⬇️ NUEVO: normalizador de paginación para tu PageResponse
   - Soporta:
     a) Spring Page: { content, number, size, totalPages, totalElements, first?, last? }
     b) Tu PageResponse: { items, total, page, size }
     c) Array simple: T[]
   ========================================================= */

export type PageUI<T> = {
  content: T[];
  number: number;
  size: number;
  totalPages: number;
  totalElements: number;
  first: boolean;
  last: boolean;
};

export function normalizePage<T>(raw: any): PageUI<T> {
  // a) Spring Page
  if (raw && Array.isArray(raw.content)) {
    const number = Number(raw.number ?? 0);
    const size = Number(raw.size ?? raw.content.length ?? 0);
    const totalElements = Number(raw.totalElements ?? raw.content.length ?? 0);
    const totalPages = Number(
      raw.totalPages ?? (size > 0 ? Math.ceil(totalElements / size) : 1)
    );
    const first = Boolean(raw.first ?? number === 0);
    const last = Boolean(raw.last ?? number + 1 >= totalPages);
    return { content: raw.content, number, size, totalPages, totalElements, first, last };
  }

  // b) Tu PageResponse
  if (raw && Array.isArray(raw.items)) {
    const number = Number(raw.page ?? 0);
    const size = Number(raw.size ?? raw.items.length ?? 0);
    const totalElements = Number(raw.total ?? raw.items.length ?? 0);
    const totalPages = size > 0 ? Math.ceil(totalElements / size) : 1;
    const first = number === 0;
    const last = number + 1 >= totalPages;
    return { content: raw.items, number, size, totalPages, totalElements, first, last };
  }

  // c) Array simple (sin paginar)
  if (Array.isArray(raw)) {
    const content = raw as T[];
    const size = content.length;
    return { content, number: 0, size, totalPages: 1, totalElements: size, first: true, last: true };
  }

  // fallback vacío
  return { content: [], number: 0, size: 0, totalPages: 0, totalElements: 0, first: true, last: true };
}

export type PaymentDto = {
  id: number;
  accountId: number;
  subscriptionId: number;
  status: 'PAID' | 'FAILED';
  amount: number | string;
  currency: string;
  paidAt?: string;        // ISO date-time
  periodStart?: string;   // ISO date
  periodEnd?: string;     // ISO date
  billingCycle?: 'MONTHLY' | 'YEARLY' | 'WEEKLY';
  provider?: string;
  providerRef?: string;
  message?: string;
};

export type PaymentResponseDTO = {
  paymentId: number;
  status: 'PAID' | 'FAILED';
  amount: number | string;
  currency: string;
  paidAt?: string;
  subscriptionId: number;
  oldNextRenewalDate?: string;
  newNextRenewalDate?: string;
  message?: string;
};

