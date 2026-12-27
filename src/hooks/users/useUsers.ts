import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/api';
import { QUERY_KEYS } from '@/constants';
import { useAuthStore } from '@/store';
import type { KycRecord, VehicleType } from '@/types';

export const useProfile = (enabled = true) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return useQuery({
    queryKey: QUERY_KEYS.ME.PROFILE,
    queryFn: () => usersApi.getProfile(),
    enabled: enabled && isAuthenticated,
  });
};

export const useUpdateProfile = () => {
  const updateUser = useAuthStore((state) => state.updateUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: usersApi.updateProfile,
    onSuccess: async (res) => {
      await updateUser(res.data);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.PROFILE });
    },
  });
};

export const useDeleteAccount = () => {
  const clearSession = useAuthStore((state) => state.clearSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => usersApi.deleteAccount(),
    onSuccess: async () => {
      await clearSession();
      queryClient.clear();
    },
  });
};

export const useVehicles = () =>
  useQuery({
    queryKey: QUERY_KEYS.ME.VEHICLES,
    queryFn: () => usersApi.getVehicles(),
  });

export const useAddVehicle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { plateNo: string; type: VehicleType; makeModel?: string; color?: string; rcDocUrl?: string }) =>
      usersApi.addVehicle(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.VEHICLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.PROFILE });
    },
  });
};

export const useDeleteVehicle = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => usersApi.deleteVehicle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.VEHICLES });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.PROFILE });
    },
  });
};

export const useKycRecords = () =>
  useQuery({
    queryKey: QUERY_KEYS.ME.KYC,
    queryFn: () => usersApi.getKyc(),
  });

export const useSubmitKyc = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { type: KycRecord['type']; referenceNumber: string; documentUrl?: string }) =>
      usersApi.submitKyc(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.KYC });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.PROFILE });
    },
  });
};

export const useDevices = () =>
  useQuery({
    queryKey: QUERY_KEYS.ME.DEVICES,
    queryFn: () => usersApi.getDevices(),
  });

export const useRemoveDevice = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (deviceId: string) => usersApi.removeDevice(deviceId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.DEVICES }),
  });
};

export const useBlocks = () =>
  useQuery({
    queryKey: QUERY_KEYS.ME.BLOCKS,
    queryFn: () => usersApi.getBlocks(),
  });

export const useUnblockUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => usersApi.unblockUser(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.ME.BLOCKS }),
  });
};
