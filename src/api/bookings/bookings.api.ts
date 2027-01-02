import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, Booking, BookingType, ChatMessage, PaginatedResponse } from '@/types';
import { apiClient } from '../client';

export const bookingsApi = {
  quote: async (payload: {
    spotId: string;
    bookingType: BookingType;
    startTime: string;
    endTime: string;
    couponCode?: string;
    usePoints?: boolean;
  }) => {
    const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.BOOKINGS.QUOTE, payload);
    return res.data;
  },

  create: async (payload: {
    spotId: string;
    vehicleId: string;
    bookingType: BookingType;
    startTime: string;
    endTime: string;
    couponCode?: string;
    usePoints?: boolean;
  }) => {
    const res = await apiClient.post<ApiResponse<Booking>>(API_ENDPOINTS.BOOKINGS.BASE, payload);
    return res.data;
  },

  list: async (params: { as?: 'seeker' | 'host'; status?: string; page?: number; limit?: number } = {}) => {
    const res = await apiClient.get<PaginatedResponse<Booking>>(API_ENDPOINTS.BOOKINGS.BASE, { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Booking>>(API_ENDPOINTS.BOOKINGS.BY_ID(id));
    return res.data;
  },

  accept: async (id: string) => {
    const res = await apiClient.post<ApiResponse<Booking>>(API_ENDPOINTS.BOOKINGS.ACCEPT(id));
    return res.data;
  },

  decline: async (id: string) => {
    const res = await apiClient.post<ApiResponse<Booking>>(API_ENDPOINTS.BOOKINGS.DECLINE(id));
    return res.data;
  },

  cancel: async (id: string, reason?: string) => {
    const res = await apiClient.post<ApiResponse<{ booking: Booking; refund: Record<string, unknown> }>>(
      API_ENDPOINTS.BOOKINGS.CANCEL(id),
      { reason }
    );
    return res.data;
  },

  getCheckInPass: async (id: string) => {
    const res = await apiClient.get<ApiResponse<{ bookingCode: string; otp: string; qrPayload: string }>>(
      API_ENDPOINTS.BOOKINGS.CHECK_IN_PASS(id)
    );
    return res.data;
  },

  verifyQr: async (qrPayload: string) => {
    const res = await apiClient.post<ApiResponse<{ verified: boolean; bookingCode: string; status: string }>>(
      API_ENDPOINTS.BOOKINGS.VERIFY_QR,
      { qrPayload }
    );
    return res.data;
  },

  checkIn: async (id: string, payload: { otp?: string; photoUrl?: string }) => {
    const res = await apiClient.post<ApiResponse<Booking>>(API_ENDPOINTS.BOOKINGS.CHECK_IN(id), payload);
    return res.data;
  },

  checkOut: async (id: string, payload: { photoUrl?: string }) => {
    const res = await apiClient.post<ApiResponse<{ booking: Booking; overstayAmount: number }>>(
      API_ENDPOINTS.BOOKINGS.CHECK_OUT(id),
      payload
    );
    return res.data;
  },

  confirmCheckOut: async (id: string) => {
    const res = await apiClient.post<ApiResponse<Booking>>(API_ENDPOINTS.BOOKINGS.CONFIRM_CHECKOUT(id));
    return res.data;
  },

  extend: async (id: string, newEndTime: string) => {
    const res = await apiClient.post<ApiResponse<{ booking: Booking; breakdown: Record<string, number> }>>(
      API_ENDPOINTS.BOOKINGS.EXTEND(id),
      { newEndTime }
    );
    return res.data;
  },

  sos: async (id: string, payload: { note?: string; lat?: number; lng?: number }) => {
    const res = await apiClient.post<ApiResponse<{ alerted: boolean }>>(API_ENDPOINTS.BOOKINGS.SOS(id), payload);
    return res.data;
  },

  invoice: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.BOOKINGS.INVOICE(id));
    return res.data;
  },

  logEvSession: async (id: string, payload: { kwhConsumed: number; meterRef?: string }) => {
    const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.BOOKINGS.EV_SESSION(id), payload);
    return res.data;
  },

  submitInsuranceClaim: async (id: string, payload: Record<string, unknown>) => {
    const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.BOOKINGS.INSURANCE_CLAIM(id), payload);
    return res.data;
  },

  submitReview: async (id: string, payload: { rating: number; comment?: string }) => {
    const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.BOOKINGS.REVIEW(id), payload);
    return res.data;
  },

  getMessages: async (id: string) => {
    const res = await apiClient.get<ApiResponse<ChatMessage[]>>(API_ENDPOINTS.BOOKINGS.MESSAGES(id));
    return res.data;
  },

  sendMessage: async (id: string, body: string) => {
    const res = await apiClient.post<ApiResponse<ChatMessage>>(API_ENDPOINTS.BOOKINGS.MESSAGES(id), { body });
    return res.data;
  },

  markMessagesRead: async (id: string) => {
    const res = await apiClient.patch<ApiResponse<{ updatedCount: number }>>(API_ENDPOINTS.BOOKINGS.MESSAGES_READ(id));
    return res.data;
  },

  openDispute: async (id: string, payload: { reason: string; description: string; evidence?: string[] }) => {
    const res = await apiClient.post<ApiResponse<Record<string, unknown>>>(API_ENDPOINTS.BOOKINGS.DISPUTE(id), payload);
    return res.data;
  },
};
