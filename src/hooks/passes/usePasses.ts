import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { passesApi } from '@/api';
import { QUERY_KEYS } from '@/constants';

export const useMyPasses = () =>
  useQuery({
    queryKey: QUERY_KEYS.PASSES.MINE,
    queryFn: () => passesApi.listMine(),
  });

export const useCreatePass = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: passesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PASSES.MINE });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
    },
  });
};

export const useCancelPass = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => passesApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PASSES.MINE });
    },
  });
};

export const useUpdatePass = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { autoRenew?: boolean; status?: 'ACTIVE' | 'PAUSED' } }) =>
      passesApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PASSES.MINE });
    },
  });
};
