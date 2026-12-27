import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, AuthTokens, User } from '@/types';
import { apiClient } from '../client';

export interface SendOtpPayload {
  phone: string;
  purpose?: 'LOGIN' | 'RECOVERY' | 'PHONE_CHANGE';
}

export interface SendOtpResult {
  phone: string;
  expiresAt: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export interface VerifyOtpPayload {
  phone: string;
  otp: string;
  role?: 'SEEKER' | 'HOST' | 'BOTH';
  name?: string;
  deviceId?: string;
  platform?: 'android' | 'ios' | 'web';
  fcmToken?: string;
}

export interface VerifyOtpResult {
  isNewUser: boolean;
  user: User;
  tokens: AuthTokens;
}

export const authApi = {
  sendOtp: async (payload: SendOtpPayload) => {
    const res = await apiClient.post<ApiResponse<SendOtpResult>>(API_ENDPOINTS.AUTH.SEND_OTP, payload);
    return res.data;
  },

  verifyOtp: async (payload: VerifyOtpPayload) => {
    const res = await apiClient.post<ApiResponse<VerifyOtpResult>>(API_ENDPOINTS.AUTH.VERIFY_OTP, payload);
    return res.data;
  },

  refresh: async (refreshToken: string, deviceId?: string) => {
    const res = await apiClient.post<ApiResponse<AuthTokens>>(API_ENDPOINTS.AUTH.REFRESH, {
      refreshToken,
      deviceId,
    });
    return res.data;
  },

  logout: async (payload: { refreshToken?: string; allDevices?: boolean }) => {
    const res = await apiClient.post<ApiResponse<{ loggedOut: string }>>(API_ENDPOINTS.AUTH.LOGOUT, payload);
    return res.data;
  },

  changePhone: async (payload: { newPhone: string; otp: string }) => {
    const res = await apiClient.post<ApiResponse<User>>(API_ENDPOINTS.AUTH.CHANGE_PHONE, payload);
    return res.data;
  },
};
