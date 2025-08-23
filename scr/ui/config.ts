import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_PC_IP = '192.168.1.5';
const DEFAULT_ACCOUNT_ID = 1;

const KEYS = {
  ip: 'server_ip',
  accountId: 'account_id',
};

export const DASHBOARD_DEFAULTS = {
  days: 30,
  notificationsLimit: 10,
  topCategories: 5,
};

// === getters / setters persistentes ===
export async function getServerIp(): Promise<string> {
  const v = await AsyncStorage.getItem(KEYS.ip);
  return v || DEFAULT_PC_IP;
}
export async function setServerIp(ip: string) {
  await AsyncStorage.setItem(KEYS.ip, ip);
}

export async function getAccountId(): Promise<number> {
  const v = await AsyncStorage.getItem(KEYS.accountId);
  return v ? Number(v) : DEFAULT_ACCOUNT_ID;
}
export async function setAccountId(id: number) {
  await AsyncStorage.setItem(KEYS.accountId, String(id));
}

// === baseURL dinámico por plataforma ===
export async function getBaseUrl(): Promise<string> {
  if (Platform.OS === 'android') {
    // emulador
    return 'http://10.0.2.2:8080/api/v1';
  }
  const ip = await getServerIp();
  return `http://${ip}:8080/api/v1`;
}
