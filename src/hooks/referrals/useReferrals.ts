import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { referralsApi } from '@/api';
import { QUERY_KEYS } from '@/constants';

export const useMyReferrals = () =>
  useQuery({
    queryKey: QUERY_KEYS.REFERRALS.ME,
    queryFn: () => referralsApi.getMe(),
  });

export const useApplyReferral = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => referralsApi.apply(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.REFERRALS.ME });
    },
  });
};

export const useHostBadges = (hostId: string) =>
  useQuery({
    queryKey: QUERY_KEYS.REFERRALS.BADGES(hostId),
    queryFn: () => referralsApi.getHostBadges(hostId),
    enabled: Boolean(hostId),
  });
