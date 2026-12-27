import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, SupportTicket } from '@/types';
import { apiClient } from '../client';

export const supportApi = {
  createTicket: async (payload: { category?: string; subject: string; message: string; priority?: string }) => {
    const res = await apiClient.post<ApiResponse<SupportTicket>>(API_ENDPOINTS.SUPPORT.TICKETS, payload);
    return res.data;
  },

  listMine: async () => {
    const res = await apiClient.get<ApiResponse<SupportTicket[]>>(API_ENDPOINTS.SUPPORT.MINE);
    return res.data;
  },

  getById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<SupportTicket>>(API_ENDPOINTS.SUPPORT.BY_ID(id));
    return res.data;
  },

  listMyDisputes: async () => {
    const res = await apiClient.get<ApiResponse<Array<Record<string, unknown>>>>(
      API_ENDPOINTS.DISPUTES.MINE
    );
    return res.data;
  },
};
