import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, type SendOtpPayload, type VerifyOtpPayload } from '@/api';
import { QUERY_KEYS } from '@/constants';
import { useAuthStore } from '@/store';

export const useSendOtp = () =>
  useMutation({
    mutationFn: (payload: SendOtpPayload) => authApi.sendOtp(payload),
  });

export const useVerifyOtp = () => {
  const setSession = useAuthStore((state) => state.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VerifyOtpPayload) => authApi.verifyOtp(payload),
    onSuccess: async (res) => {
      await setSession(res.data.user, res.data.tokens);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.PROFILE });
    },
  });
};

export const useLogout = () => {
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const clearSession = useAuthStore((state) => state.clearSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (allDevices?: boolean) =>
      authApi.logout({ refreshToken: refreshToken ?? undefined, allDevices: allDevices ?? false }),
    onSettled: async () => {
      await clearSession();
      queryClient.clear();
    },
  });
};

export const useChangePhone = () => {
  const updateUser = useAuthStore((state) => state.updateUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { newPhone: string; otp: string }) => authApi.changePhone(payload),
    onSuccess: async (res) => {
      await updateUser({ phone: res.data.phone });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.PROFILE });
    },
  });
};
