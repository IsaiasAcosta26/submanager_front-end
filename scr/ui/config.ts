import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_PC_IP = '192.168.1.5';
const DEFAULT_ACCOUNT_ID = 1;

const KEYS = {
  ip: 'server_ip',
  accountId: 'account_id',
  dashboardFilters: 'dashboard_filters',
};

export type DashboardFilters = {
  days: number;
  notificationsLimit: number;
  topCategories: number;
};

export const DASHBOARD_DEFAULTS: DashboardFilters = {
  days: 30,
  notificationsLimit: 10,
  topCategories: 5,
};

// === IP del servidor ===
export async function getServerIp(): Promise<string> {
  const v = await AsyncStorage.getItem(KEYS.ip);
  return v || DEFAULT_PC_IP;
}
export async function setServerIp(ip: string) {
  await AsyncStorage.setItem(KEYS.ip, ip);
}

// === Account ID ===
export async function getAccountId(): Promise<number> {
  const v = await AsyncStorage.getItem(KEYS.accountId);
  return v ? Number(v) : DEFAULT_ACCOUNT_ID;
}
export async function setAccountId(id: number) {
  await AsyncStorage.setItem(KEYS.accountId, String(id));
}

// === Base URL dinámico ===
export async function getBaseUrl(): Promise<string> {
  if (Platform.OS === 'android') {
    // Emulador Android
    return 'http://10.0.2.2:8080/api/v1';
  }
  const ip = await getServerIp();
  return `http://${ip}:8080/api/v1`;
}

// === Filtros del Dashboard (persistentes) ===
export async function getDashboardFilters(): Promise<DashboardFilters> {
  const json = await AsyncStorage.getItem(KEYS.dashboardFilters);
  if (!json) return { ...DASHBOARD_DEFAULTS };
  try {
    const parsed = JSON.parse(json);
    // Sanitiza y asegura mínimos
    return {
      days: Math.max(1, Number(parsed.days ?? DASHBOARD_DEFAULTS.days)),
      notificationsLimit: Math.max(1, Number(parsed.notificationsLimit ?? DASHBOARD_DEFAULTS.notificationsLimit)),
      topCategories: Math.max(1, Number(parsed.topCategories ?? DASHBOARD_DEFAULTS.topCategories)),
    };
  } catch {
    return { ...DASHBOARD_DEFAULTS };
  }
}

export async function setDashboardFilters(next: Partial<DashboardFilters>) {
  const current = await getDashboardFilters();
  const merged: DashboardFilters = {
    days: Math.max(1, Number(next.days ?? current.days)),
    notificationsLimit: Math.max(1, Number(next.notificationsLimit ?? current.notificationsLimit)),
    topCategories: Math.max(1, Number(next.topCategories ?? current.topCategories)),
  };
  await AsyncStorage.setItem(KEYS.dashboardFilters, JSON.stringify(merged));
  return merged;
}
