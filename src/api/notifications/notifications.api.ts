import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse, NotificationItem, PaginatedResponse } from '@/types';
import { apiClient } from '../client';

export const notificationsApi = {
  list: async (params: { unreadOnly?: boolean; page?: number; limit?: number } = {}) => {
    const query = {
      ...params,
      ...(params.unreadOnly !== undefined && { unreadOnly: String(params.unreadOnly) }),
    };
    const res = await apiClient.get<PaginatedResponse<NotificationItem>>(API_ENDPOINTS.NOTIFICATIONS.BASE, {
      params: query,
    });
    return res.data;
  },

  markAsRead: async (id: string) => {
    const res = await apiClient.patch<ApiResponse<NotificationItem>>(API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
    return res.data;
  },

  markAllAsRead: async () => {
    const res = await apiClient.patch<ApiResponse<{ updatedCount: number }>>(API_ENDPOINTS.NOTIFICATIONS.READ_ALL);
    return res.data;
  },
};
