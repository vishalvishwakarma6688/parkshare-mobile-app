import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { waitlistApi } from '@/api';
import { QUERY_KEYS } from '@/constants';

export const useMyWaitlist = () =>
  useQuery({
    queryKey: QUERY_KEYS.WAITLIST.MINE,
    queryFn: () => waitlistApi.listMine(),
  });

export const useCreateWaitlist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: waitlistApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WAITLIST.MINE });
    },
  });
};

export const useDeleteWaitlist = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => waitlistApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.WAITLIST.MINE });
    },
  });
};
