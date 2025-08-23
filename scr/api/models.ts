// ====== Contratos flexibles (no rompemos si el BE cambia nombres) ======

export type DashboardDto = {
  accountId?: number;
  summary?: { totalSpend?: number; periodDays?: number };
  topCategories?: Array<{ category?: string; name?: string; amount?: number; value?: number }>;
  monthlySpend?: Array<{ month?: string; label?: string; period?: string; amount?: number; value?: number }>;
  notifications?: Array<{ id?: string | number; title?: string; createdAt?: string }>;
} & Record<string, any>;

// ====== Forma normalizada para la UI ======

export type DashboardUI = {
  summary: { totalSpend: number; periodDays: number };
  topCategories: Array<{ category: string; amount: number }>;
  monthlySpend: Array<{ label: string; amount: number }>;
  notifications: Array<{ id: string | number; title: string; createdAt?: string }>;
};

// ====== Mapper central (si el BE cambia, tocamos sólo aquí) ======

export const mapDashboardToUI = (dto: DashboardDto): DashboardUI => {
  const cats = (dto.topCategories ?? (dto as any).categories ?? []) as any[];
  const months = (dto.monthlySpend ?? (dto as any).spendByMonth ?? (dto as any).months ?? []) as any[];
  const notifs = (dto.notifications ?? (dto as any).alerts ?? []) as any[];

  return {
    summary: {
      totalSpend: Number(dto.summary?.totalSpend ?? (dto as any).totalSpend ?? 0),
      periodDays: Number(dto.summary?.periodDays ?? (dto as any).periodDays ?? 30),
    },
    topCategories: cats.map((it) => ({
      category: it.category ?? it.name ?? it.title ?? 'N/A',
      amount: Number(it.amount ?? it.value ?? 0),
    })),
    monthlySpend: months.map((it) => ({
      label: it.month ?? it.label ?? it.period ?? 'N/A',
      amount: Number(it.amount ?? it.value ?? 0),
    })),
    notifications: notifs.map((it, i) => ({
      id: it.id ?? i,
      title: it.title ?? 'Notificación',
      createdAt: it.createdAt,
    })),
  };
};
