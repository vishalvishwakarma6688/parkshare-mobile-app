import { API_ENDPOINTS } from '@/constants';
import type { ApiResponse } from '@/types';
import { apiClient } from '../client';

export interface UploadedFile {
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
}

export const uploadsApi = {
  uploadSingle: async (formData: FormData) => {
    const res = await apiClient.post<ApiResponse<UploadedFile>>(API_ENDPOINTS.UPLOADS.SINGLE, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  uploadMultiple: async (formData: FormData) => {
    const res = await apiClient.post<ApiResponse<{ count: number; files: UploadedFile[] }>>(
      API_ENDPOINTS.UPLOADS.MULTIPLE,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return res.data;
  },
};
