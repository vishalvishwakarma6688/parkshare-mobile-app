import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supportApi } from '@/api';
import { QUERY_KEYS } from '@/constants';

export const useMyTickets = () =>
  useQuery({
    queryKey: QUERY_KEYS.SUPPORT.TICKETS,
    queryFn: () => supportApi.listMine(),
  });

export const useCreateTicket = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: supportApi.createTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SUPPORT.TICKETS });
    },
  });
};

export const useMyDisputes = () =>
  useQuery({
    queryKey: QUERY_KEYS.DISPUTES.MINE,
    queryFn: () => supportApi.listMyDisputes(),
  });
