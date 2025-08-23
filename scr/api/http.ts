import axios from 'axios';
import { getBaseUrl } from '../ui/config';

export const http = axios.create({
  timeout: 15000,
});

// JWT opcional a futuro:
// http.interceptors.request.use(async (config) => {
//   const token = await getAuthToken();
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   return config;
// });

http.interceptors.request.use(async (config) => {
  // baseURL dinámico
  config.baseURL = await getBaseUrl();
  return config;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const e: any = err ?? {};
    console.error(
      'API error →',
      JSON.stringify(
        {
          url: e.config?.url,
          method: e.config?.method,
          baseURL: e.config?.baseURL,
          status: e.response?.status,
          code: e.code,
          data: e.response?.data,
          message: e.message,
        },
        null,
        2
      )
    );
    return Promise.reject(err);
  }
);
