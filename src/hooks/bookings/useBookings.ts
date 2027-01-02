import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingsApi } from '@/api';
import { QUERY_KEYS } from '@/constants';
import type { BookingType } from '@/types';

export const useBookingQuote = () =>
  useMutation({
    mutationFn: (payload: {
      spotId: string;
      bookingType: BookingType;
      startTime: string;
      endTime: string;
      couponCode?: string;
      usePoints?: boolean;
    }) => bookingsApi.quote(payload),
  });

export const useBookings = (as: 'seeker' | 'host' = 'seeker', status?: string) =>
  useQuery({
    queryKey: QUERY_KEYS.BOOKINGS.LIST(as, status),
    queryFn: () => bookingsApi.list({ as, status }),
  });

export const useBookingDetail = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id),
    queryFn: () => bookingsApi.getById(id),
    enabled: Boolean(id),
  });

export const useCreateBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: bookingsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.ALL });
    },
  });
};

export const useAcceptBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookingsApi.accept(id),
    onSuccess: (_res, id) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
    },
  });
};

export const useDeclineBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookingsApi.decline(id),
    onSuccess: (_res, id) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
    },
  });
};

export const useCancelBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => bookingsApi.cancel(id, reason),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
    },
  });
};

export const useCheckInPass = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.BOOKINGS.CHECK_IN_PASS(id),
    queryFn: () => bookingsApi.getCheckInPass(id),
    enabled: Boolean(id),
  });

export const useCheckIn = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { otp?: string; photoUrl?: string } }) =>
      bookingsApi.checkIn(id, payload),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
    },
  });
};

export const useCheckOut = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { photoUrl?: string } }) =>
      bookingsApi.checkOut(id, payload),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
    },
  });
};

export const useConfirmCheckOut = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bookingsApi.confirmCheckOut(id),
    onSuccess: (_res, id) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.PAYMENTS.WALLET });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.HOST_DASHBOARD });
    },
  });
};

export const useExtendBooking = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, newEndTime }: { id: string; newEndTime: string }) =>
      bookingsApi.extend(id, newEndTime),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
    },
  });
};

export const useBookingInvoice = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.BOOKINGS.INVOICE(id),
    queryFn: () => bookingsApi.invoice(id),
    enabled: Boolean(id),
  });

export const useBookingMessages = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.BOOKINGS.MESSAGES(id),
    queryFn: () => bookingsApi.getMessages(id),
    enabled: Boolean(id),
  });

export const useSendBookingMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => bookingsApi.sendMessage(id, body),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.MESSAGES(id) });
    },
  });
};

export const useSubmitReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { rating: number; comment?: string } }) =>
      bookingsApi.submitReview(id, payload),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.ALL });
    },
  });
};

export const useTriggerSos = () =>
  useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { note?: string; lat?: number; lng?: number } }) =>
      bookingsApi.sos(id, payload),
  });

export const useVerifyQr = () =>
  useMutation({
    mutationFn: (qrPayload: string) => bookingsApi.verifyQr(qrPayload),
  });

export const useLogEvSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { kwhConsumed: number; meterRef?: string } }) =>
      bookingsApi.logEvSession(id, payload),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.INVOICE(id) });
    },
  });
};

export const useOpenDispute = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { reason: string; description: string; evidence?: string[] };
    }) => bookingsApi.openDispute(id, payload),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.ALL });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.DISPUTES.MINE });
    },
  });
};

export const useSubmitInsuranceClaim = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        incidentType: 'SCRATCH' | 'DENT' | 'THEFT' | 'THIRD_PARTY_DAMAGE';
        description: string;
        claimAmount?: number;
        evidence?: string[];
      };
    }) => bookingsApi.submitInsuranceClaim(id, payload),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.BOOKINGS.DETAIL(id) });
    },
  });
};
