import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, VehicleType, WaitlistEntry } from '@/types';
import { apiClient } from '../client';

export const waitlistApi = {
  create: async (payload: { label?: string; lat: number; lng: number; radiusKm?: number; vehicleSize?: VehicleType; hasEv?: boolean; maxHourlyPrice?: number }) => {
    const res = await apiClient.post<ApiResponse<WaitlistEntry>>(API_ENDPOINTS.WAITLIST.BASE, payload);
    return res.data;
  },

  listMine: async () => {
    const res = await apiClient.get<ApiResponse<WaitlistEntry[]>>(API_ENDPOINTS.WAITLIST.MINE);
    return res.data;
  },

  remove: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<{ deleted: boolean }>>(API_ENDPOINTS.WAITLIST.BY_ID(id));
    return res.data;
  },
};
