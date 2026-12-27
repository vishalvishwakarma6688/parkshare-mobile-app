import { useQuery } from '@tanstack/react-query';
import { contentApi } from '@/api';
import { QUERY_KEYS } from '@/constants';

export const usePublicConfig = () =>
  useQuery({
    queryKey: QUERY_KEYS.CONTENT.CONFIG,
    queryFn: () => contentApi.getConfig(),
    staleTime: 10 * 60 * 1000,
  });

export const useFaqs = () =>
  useQuery({
    queryKey: QUERY_KEYS.CONTENT.FAQ,
    queryFn: () => contentApi.getFaqs(),
    staleTime: 10 * 60 * 1000,
  });

export const usePolicies = () =>
  useQuery({
    queryKey: QUERY_KEYS.CONTENT.POLICIES,
    queryFn: () => contentApi.getPolicies(),
    staleTime: 10 * 60 * 1000,
  });
