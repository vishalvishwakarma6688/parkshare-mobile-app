import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse } from '@/types';
import { apiClient } from '../client';

export const referralsApi = {
  getMe: async () => {
    const res = await apiClient.get<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.REFERRALS.ME);
    return res.data;
  },

  apply: async (referralCode: string) => {
    const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.REFERRALS.APPLY, {
      referralCode,
    });
    return res.data;
  },

  getHostBadges: async (hostId: string) => {
    const res = await apiClient.get<ApiResponse<{ hostId: string; badges: Array<{ code: string; label: string }> }>>(
      API_ENDPOINTS.REFERRALS.HOST_BADGES(hostId)
    );
    return res.data;
  },
};
