import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore, getRefreshToken, authStoreActions } from '../../store/authStore';

// 💡 Se cambia 'localhost' por tu IP local real para que el emulador/celular pueda conectar
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.100.17:3000/api';

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor de Solicitud (Request)
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Control de refrescos simultáneos
let isRefreshing = false;
let pendingRequests: Array<(token: string) => void> = [];

function resolvePendingRequests(token: string) {
  pendingRequests.forEach((callback) => callback(token));
  pendingRequests = [];
}

// Interceptor de Respuesta (Response)
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status !== 401 || originalRequest._retry) {
      if (error.response?.status === 401) {
        // 💡 Se actualiza para usar authStoreActions estático
        await authStoreActions.clearSession();
      }
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve) => {
        pendingRequests.push((newToken: string) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          resolve(apiClient(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // 💡 Se remueve el 'await' porque getRefreshToken() lee sincrónicamente de la memoria
      const refreshToken = getRefreshToken(); 
      if (!refreshToken) throw new Error('NO_REFRESH_TOKEN');

      const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });

      // 💡 Se actualiza para usar authStoreActions conforme al nuevo store
      authStoreActions.updateAccessToken(data.accessToken);
      resolvePendingRequests(data.accessToken);

      originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      // 💡 Se actualiza para usar authStoreActions estático
      await authStoreActions.clearSession();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);