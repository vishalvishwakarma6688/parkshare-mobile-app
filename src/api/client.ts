import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_ENDPOINTS, APP_CONFIG } from '@/constants';
import { useAuthStore } from '@/store';
import type { ApiResponse, AuthTokens } from '@/types';

export const apiClient = axios.create({
  baseURL: APP_CONFIG.API_BASE_URL,
  timeout: APP_CONFIG.REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

const flushQueue = (error: unknown, newToken: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error || !newToken) {
      promise.reject(error);
    } else {
      promise.resolve(newToken);
    }
  });
  failedQueue = [];
};

// Attach Bearer access token automatically
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 with single-flight refresh token rotation
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // Do not retry auth endpoints themselves
    const url = originalRequest.url ?? '';
    if (url.includes(API_ENDPOINTS.AUTH.REFRESH) || url.includes(API_ENDPOINTS.AUTH.VERIFY_OTP)) {
      return Promise.reject(error);
    }

    const { refreshToken, setTokens, clearSession } = useAuthStore.getState();
    if (!refreshToken) {
      await clearSession();
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({
          resolve: (token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            resolve(apiClient(originalRequest));
          },
          reject,
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const response = await axios.post<ApiResponse<AuthTokens>>(
        `${APP_CONFIG.API_BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
        { refreshToken }
      );
      const newTokens = response.data.data;
      await setTokens(newTokens);
      flushQueue(null, newTokens.accessToken);

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
      }
      return apiClient(originalRequest);
    } catch (refreshError) {
      flushQueue(refreshError, null);
      await clearSession();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);
