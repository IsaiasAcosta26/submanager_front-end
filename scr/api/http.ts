import axios from 'axios';
import { BASE_URL } from '../ui/config';

export const http = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

// Si luego agregamos JWT, sólo descomenta aquí y no tocamos pantallas
// http.interceptors.request.use(async (config) => {
//   const token = await getAuthToken(); // TODO
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   return config;
// });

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
