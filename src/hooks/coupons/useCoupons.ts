import { useMutation, useQuery } from '@tanstack/react-query';
import { couponsApi } from '@/api';
import { QUERY_KEYS } from '@/constants';
import type { BookingType } from '@/types';

export const useActiveCoupons = () =>
  useQuery({
    queryKey: QUERY_KEYS.COUPONS.ACTIVE,
    queryFn: () => couponsApi.getActive(),
  });

export const useValidateCoupon = () =>
  useMutation({
    mutationFn: (payload: { code: string; baseAmount: number; bookingType: BookingType }) =>
      couponsApi.validate(payload),
  });
