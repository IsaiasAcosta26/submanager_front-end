import { Platform } from 'react-native';


const PC_IP = '192.168.1.5';

export const BASE_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8080/api/v1'
    : `http://${PC_IP}:8080/api/v1`;

/** Temporal mientras integramos auth */
export const ACCOUNT_ID = 1;

export const DASHBOARD_DEFAULTS = {
  days: 30,
  notificationsLimit: 10,
  topCategories: 5,
};
