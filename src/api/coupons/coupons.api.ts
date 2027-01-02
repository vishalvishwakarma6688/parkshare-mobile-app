import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, BookingType } from '@/types';
import { apiClient } from '../client';

export interface ActiveCoupon {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  discountType: 'FLAT' | 'PERCENT';
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount: number;
  applicableTo: 'ALL' | 'HOURLY' | 'DAILY' | 'MONTHLY';
  firstBookingOnly: boolean;
  validTo?: string | null;
}

export const couponsApi = {
  getActive: async () => {
    const res = await apiClient.get<ApiResponse<ActiveCoupon[]>>(API_ENDPOINTS.COUPONS.ACTIVE);
    return res.data;
  },

  validate: async (payload: { code: string; baseAmount: number; bookingType: BookingType }) => {
    const res = await apiClient.post<
      ApiResponse<{ code: string; title: string; discountAmount: number; finalBaseAmount: number }>
    >(API_ENDPOINTS.COUPONS.VALIDATE, payload);
    return res.data;
  },
};
