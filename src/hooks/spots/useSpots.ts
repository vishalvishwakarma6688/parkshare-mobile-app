import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { spotsApi, type SearchSpotsParams } from '@/api';
import { QUERY_KEYS } from '@/constants';
import type { SpotType, VehicleType } from '@/types';

export const useSearchSpots = (params: SearchSpotsParams, enabled = true) =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.SEARCH(params as unknown as Record<string, unknown>),
    queryFn: () => spotsApi.search(params),
    enabled,
  });

export const useSuggestedPrice = (
  params: { lat: number; lng: number; radius?: number; type?: SpotType; vehicleSize?: VehicleType },
  enabled = true
) =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.SUGGESTED_PRICE(params as unknown as Record<string, unknown>),
    queryFn: () => spotsApi.suggestedPrice(params),
    enabled,
  });

export const useDemandHeatmap = (params: { lat: number; lng: number; radius?: number; gridSizeKm?: number }, enabled = true) =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.HEATMAP(params as unknown as Record<string, unknown>),
    queryFn: () => spotsApi.heatmap(params),
    enabled,
  });

export const useSpotDetail = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.DETAIL(id),
    queryFn: () => spotsApi.getById(id),
    enabled: Boolean(id),
  });

export const useSpotReviews = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.REVIEWS(id),
    queryFn: () => spotsApi.getReviews(id),
    enabled: Boolean(id),
  });

export const useMySpots = () =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.HOST_MINE,
    queryFn: () => spotsApi.getMySpots(),
  });

export const useHostDashboard = () =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.HOST_DASHBOARD,
    queryFn: () => spotsApi.getHostDashboard(),
  });

export const useHostAnalytics = () =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.HOST_ANALYTICS,
    queryFn: () => spotsApi.getHostAnalytics(),
  });

export const useSpotCalendar = (id: string, range?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: QUERY_KEYS.SPOTS.CALENDAR(id, range),
    queryFn: () => spotsApi.getCalendar(id, range),
    enabled: Boolean(id),
  });

export const useCreateSpot = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: spotsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.HOST_MINE });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.HOST_DASHBOARD });
    },
  });
};

export const useUpdateSpot = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      spotsApi.update(id, payload),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.HOST_MINE });
    },
  });
};

export const useSetSpotAvailability = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, slots }: { id: string; slots: Array<Record<string, unknown>> }) =>
      spotsApi.setAvailability(id, slots),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.DETAIL(id) });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.CALENDAR(id) });
    },
  });
};

export const useAddBlackout = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { startDatetime: string; endDatetime: string; reason?: string } }) =>
      spotsApi.addBlackout(id, payload),
    onSuccess: (_res, { id }) => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SPOTS.CALENDAR(id) });
    },
  });
};
