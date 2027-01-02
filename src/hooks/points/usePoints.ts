import { useQuery } from '@tanstack/react-query';
import { pointsApi } from '@/api';
import { QUERY_KEYS } from '@/constants';

export const useMyPoints = () =>
  useQuery({
    queryKey: QUERY_KEYS.POINTS.ME,
    queryFn: () => pointsApi.getMe(),
  });
