import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, MonthlyPass } from '@/types';
import { apiClient } from '../client';

export const passesApi = {
  create: async (payload: { spotId: string; vehicleId: string; startDate?: string; autoRenew?: boolean }) => {
    const res = await apiClient.post<ApiResponse<{ pass: MonthlyPass }>>(API_ENDPOINTS.PASSES.BASE, payload);
    return res.data;
  },

  listMine: async () => {
    const res = await apiClient.get<ApiResponse<MonthlyPass[]>>(API_ENDPOINTS.PASSES.MINE);
    return res.data;
  },

  getById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<MonthlyPass>>(API_ENDPOINTS.PASSES.BY_ID(id));
    return res.data;
  },

  update: async (id: string, payload: { autoRenew?: boolean; status?: 'ACTIVE' | 'PAUSED' }) => {
    const res = await apiClient.patch<ApiResponse<MonthlyPass>>(API_ENDPOINTS.PASSES.BY_ID(id), payload);
    return res.data;
  },

  cancel: async (id: string) => {
    const res = await apiClient.post<ApiResponse<MonthlyPass>>(API_ENDPOINTS.PASSES.CANCEL(id));
    return res.data;
  },
};
