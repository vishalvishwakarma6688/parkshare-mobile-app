import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { paymentsApi } from '@/api';
import { QUERY_KEYS } from '@/constants';

export const useWallet = () =>
  useQuery({
    queryKey: QUERY_KEYS.PAYMENTS.WALLET,
    queryFn: () => paymentsApi.getWallet(),
  });

export const useCreatePaymentOrder = () =>
  useMutation({
    mutationFn: paymentsApi.createOrder,
  });

export const useRequestPayout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: paymentsApi.requestPayout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PAYMENTS.WALLET });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.HOST_DASHBOARD });
    },
  });
};
