import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse } from '@/types';
import { apiClient } from '../client';

export const contentApi = {
  getConfig: async () => {
    const res = await apiClient.get<ApiResponse<Array<{ key: string; value: unknown; description?: string }>>>(
      API_ENDPOINTS.CONTENT.CONFIG
    );
    return res.data;
  },

  getFaqs: async () => {
    const res = await apiClient.get<ApiResponse<Array<{ id: string; category: string; question: string; answer: string }>>>(
      API_ENDPOINTS.CONTENT.FAQ
    );
    return res.data;
  },

  getPolicies: async () => {
    const res = await apiClient.get<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.CONTENT.POLICIES);
    return res.data;
  },
};
