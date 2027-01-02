import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse } from '@/types';
import { apiClient } from '../client';

export interface PointTransaction {
  id: string;
  points: number;
  type: string;
  description: string;
  balanceAfter: number;
  createdAt: string;
}

export interface MyPointsResponse {
  balance: number;
  inrValue: number;
  config: {
    earnPercent: number;
    pointsPerRupee: number;
    maxRedeemPercent: number;
    reviewBonus: number;
  };
  transactions: PointTransaction[];
}

export const pointsApi = {
  getMe: async () => {
    const res = await apiClient.get<ApiResponse<MyPointsResponse>>(API_ENDPOINTS.POINTS.ME);
    return res.data;
  },
};
