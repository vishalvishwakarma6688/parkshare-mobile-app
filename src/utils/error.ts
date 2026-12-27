import axios from 'axios';
import type { ApiErrorPayload } from '@/types';

export const getErrorMessage = (error: unknown, fallback = 'Something went wrong. Please try again.'): string => {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const data = error.response?.data;
    if (data?.errors && data.errors.length > 0) {
      return data.errors[0].message;
    }
    if (data?.message) return data.message;
    if (error.code === 'ECONNABORTED') return 'Request timed out. Please check your connection.';
    if (!error.response) return 'Unable to reach server. Make sure the backend is running.';
  }
  if (error instanceof Error) return error.message;
  return fallback;
};
