import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, PaginatedResponse, Spot, SpotType, VehicleType } from '@/types';
import { apiClient } from '../client';

export interface SearchSpotsParams {
  lat: number;
  lng: number;
  radius?: number;
  q?: string;
  from?: string;
  to?: string;
  type?: SpotType;
  vehicleSize?: VehicleType;
  hasEv?: boolean;
  maxHourlyPrice?: number;
  page?: number;
  limit?: number;
}

export const spotsApi = {
  search: async (params: SearchSpotsParams) => {
    const query = {
      ...params,
      ...(params.hasEv !== undefined && { hasEv: String(params.hasEv) }),
    };
    const res = await apiClient.get<PaginatedResponse<Spot>>(API_ENDPOINTS.SPOTS.SEARCH, { params: query });
    return res.data;
  },

  suggestedPrice: async (params: { lat: number; lng: number; radius?: number; type?: SpotType; vehicleSize?: VehicleType }) => {
    const res = await apiClient.get<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.SPOTS.SUGGESTED_PRICE, { params });
    return res.data;
  },

  heatmap: async (params: { lat: number; lng: number; radius?: number; gridSizeKm?: number }) => {
    const res = await apiClient.get<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.SPOTS.HEATMAP, { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Spot>>(API_ENDPOINTS.SPOTS.BY_ID(id));
    return res.data;
  },

  getReviews: async (id: string) => {
    const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>(API_ENDPOINTS.SPOTS.REVIEWS(id));
    return res.data;
  },

  getMySpots: async (page = 1, limit = 20) => {
    const res = await apiClient.get<PaginatedResponse<Spot>>(API_ENDPOINTS.SPOTS.HOST_MINE, { params: { page, limit } });
    return res.data;
  },

  getHostDashboard: async () => {
    const res = await apiClient.get<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.SPOTS.HOST_DASHBOARD);
    return res.data;
  },

  getHostAnalytics: async () => {
    const res = await apiClient.get<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.SPOTS.HOST_ANALYTICS);
    return res.data;
  },

  getCalendar: async (id: string, params?: { from?: string; to?: string }) => {
    const res = await apiClient.get<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.SPOTS.CALENDAR(id), { params });
    return res.data;
  },

  create: async (payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiResponse<Spot>>(API_ENDPOINTS.SPOTS.BASE, payload);
    return res.data;
  },

  update: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.put<ApiResponse<Spot>>(API_ENDPOINTS.SPOTS.BY_ID(id), payload);
    return res.data;
  },

  setAvailability: async (id: string, slots: Array<Record<string, unknown>>) => {
    const res = await apiClient.put<ApiResponse<unknown[]>>(API_ENDPOINTS.SPOTS.AVAILABILITY(id), { slots });
    return res.data;
  },

  addBlackout: async (id: string, payload: { startDatetime: string; endDatetime: string; reason?: string }) => {
    const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.SPOTS.BLACKOUTS(id), payload);
    return res.data;
  },
};
