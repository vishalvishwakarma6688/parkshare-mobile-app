import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, KycRecord, User, Vehicle, VehicleType } from '@/types';
import { apiClient } from '../client';

export interface ProfileDetails extends User {
  vehicles: Vehicle[];
  kycRecords: KycRecord[];
  wallet?: { balance: number; hold: number; currency: string };
}

export const usersApi = {
  getProfile: async () => {
    const res = await apiClient.get<ApiResponse<ProfileDetails>>(API_ENDPOINTS.ME.PROFILE);
    return res.data;
  },

  updateProfile: async (payload: Partial<Pick<User, 'name' | 'email' | 'photoUrl' | 'language'>> & { role?: 'SEEKER' | 'HOST' | 'BOTH'; payoutUpi?: string; payoutBank?: string }) => {
    const res = await apiClient.put<ApiResponse<User>>(API_ENDPOINTS.ME.PROFILE, payload);
    return res.data;
  },

  deleteAccount: async () => {
    const res = await apiClient.delete<ApiResponse<{ deleted: boolean }>>(API_ENDPOINTS.ME.PROFILE);
    return res.data;
  },

  getVehicles: async () => {
    const res = await apiClient.get<ApiResponse<Vehicle[]>>(API_ENDPOINTS.ME.VEHICLES);
    return res.data;
  },

  addVehicle: async (payload: { plateNo: string; type: VehicleType; makeModel?: string; color?: string; rcDocUrl?: string }) => {
    const res = await apiClient.post<ApiResponse<Vehicle>>(API_ENDPOINTS.ME.VEHICLES, payload);
    return res.data;
  },

  deleteVehicle: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<{ deleted: boolean }>>(API_ENDPOINTS.ME.VEHICLE_BY_ID(id));
    return res.data;
  },

  getKyc: async () => {
    const res = await apiClient.get<ApiResponse<KycRecord[]>>(API_ENDPOINTS.ME.KYC);
    return res.data;
  },

  submitKyc: async (payload: { type: KycRecord['type']; referenceNumber: string; documentUrl?: string }) => {
    const res = await apiClient.post<ApiResponse<KycRecord>>(API_ENDPOINTS.ME.KYC, payload);
    return res.data;
  },

  getDevices: async () => {
    const res = await apiClient.get<ApiResponse<Array<{ id: string; deviceId: string; platform?: string; lastSeenAt: string }>>>(API_ENDPOINTS.ME.DEVICES);
    return res.data;
  },

  removeDevice: async (deviceId: string) => {
    const res = await apiClient.delete<ApiResponse<{ removed: boolean }>>(API_ENDPOINTS.ME.DEVICE_BY_ID(deviceId));
    return res.data;
  },

  getBlocks: async () => {
    const res = await apiClient.get<ApiResponse<Array<{ id: string; reason?: string; user: User }>>>(API_ENDPOINTS.ME.BLOCKS);
    return res.data;
  },

  blockUser: async (payload: { blockedId: string; reason?: string }) => {
    const res = await apiClient.post<ApiResponse<{ id: string }>>(API_ENDPOINTS.ME.BLOCKS, payload);
    return res.data;
  },

  unblockUser: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<{ unblocked: boolean }>>(API_ENDPOINTS.ME.BLOCK_BY_ID(id));
    return res.data;
  },
};
