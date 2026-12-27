import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, Payout, Wallet } from '@/types';
import { apiClient } from '../client';

export const paymentsApi = {
  createOrder: async (payload: { bookingId: string; gateway?: 'RAZORPAY' | 'CASHFREE' | 'MOCK'; method?: 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET' }) => {
    const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.PAYMENTS.CREATE_ORDER, payload);
    return res.data;
  },

  getWallet: async () => {
    const res = await apiClient.get<ApiResponse<{ wallet: Wallet; payouts: Payout[] }>>(API_ENDPOINTS.PAYMENTS.WALLET);
    return res.data;
  },

  requestPayout: async (payload: { amount: number; mode?: 'STANDARD' | 'INSTANT'; destination?: string }) => {
    const res = await apiClient.post<ApiResponse<Payout>>(API_ENDPOINTS.PAYMENTS.PAYOUTS, payload);
    return res.data;
  },
};
