import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientButton, GradientCard } from '@/components/common';
import {
  APP_CONFIG,
  FontSizes,
  FontWeights,
  Gradients,
  Palette,
  Radii,
  ROUTES,
  Spacing,
  SPOT_TYPES,
  VEHICLE_TYPES,
  FontFamilies,
} from '@/constants';
import { useCreateWaitlist, useCurrentLocation, useSearchSpots } from '@/hooks';
import { useAppStore } from '@/store';
import type { Spot, SpotType, VehicleType } from '@/types';
import { formatDistance, formatINR, getErrorMessage } from '@/utils';

const RADIUS_OPTIONS = [1, 3, 5, 10, 25] as const;

const SPOT_TYPE_OPTIONS: Array<{ value?: SpotType; label: string }> = [
  { value: undefined, label: 'All Types' },
  { value: SPOT_TYPES.COVERED, label: 'Covered' },
  { value: SPOT_TYPES.BASEMENT, label: 'Basement' },
  { value: SPOT_TYPES.OPEN, label: 'Open' },
];

const VEHICLE_SIZE_OPTIONS: Array<{ value?: VehicleType; label: string }> = [
  { value: undefined, label: 'Any Size' },
  { value: VEHICLE_TYPES.TWO_WHEELER, label: '2-Wheeler' },
  { value: VEHICLE_TYPES.HATCHBACK, label: 'Hatchback' },
  { value: VEHICLE_TYPES.SEDAN, label: 'Sedan' },
  { value: VEHICLE_TYPES.SUV, label: 'SUV' },
];

const PRICE_OPTIONS: Array<{ value?: number; label: string }> = [
  { value: undefined, label: 'Any Price' },
  { value: 30, label: '≤ ₹30/hr' },
  { value: 50, label: '≤ ₹50/hr' },
  { value: 100, label: '≤ ₹100/hr' },
];

export default function SearchScreen() {
  const userLocation = useAppStore((state) => state.userLocation);
  const setUserLocation = useAppStore((state) => state.setUserLocation);
  const searchFilters = useAppStore((state) => state.searchFilters);
  const setSearchFilters = useAppStore((state) => state.setSearchFilters);
  const resetSearchFilters = useAppStore((state) => state.resetSearchFilters);

  const gps = useCurrentLocation();
  const createWaitlistMutation = useCreateWaitlist();

  const [keyword, setKeyword] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Debounce keyword before querying backend globally
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword.trim()), 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  // Auto-resolve GPS once if not already shared from Home
  useEffect(() => {
    if (userLocation) return;
    let active = true;
    gps.fetchLocation().then((resolved) => {
      if (!active || !resolved) return;
      setUserLocation({
        lat: resolved.lat,
        lng: resolved.lng,
        label: resolved.city || resolved.address || 'Current GPS',
      });
    });
    return () => {
      active = false;
    };
  }, [userLocation, gps.fetchLocation, setUserLocation]);

  const activeCoords = useMemo(
    () =>
      userLocation ?? {
        lat: 20.5937,
        lng: 78.9629,
        label: gps.loading ? 'Detecting location...' : 'All Cities',
      },
    [userLocation, gps.loading]
  );

  const queryParams = useMemo(
    () => ({
      lat: activeCoords.lat,
      lng: activeCoords.lng,
      radius: searchFilters.radius,
      ...(debouncedKeyword ? { q: debouncedKeyword } : !userLocation ? { q: 'a' } : {}),
      ...(searchFilters.type ? { type: searchFilters.type } : {}),
      ...(searchFilters.vehicleSize ? { vehicleSize: searchFilters.vehicleSize } : {}),
      ...(searchFilters.hasEv ? { hasEv: true } : {}),
      ...(searchFilters.maxHourlyPrice ? { maxHourlyPrice: searchFilters.maxHourlyPrice } : {}),
    }),
    [activeCoords, searchFilters, debouncedKeyword, userLocation]
  );

  const spotsQuery = useSearchSpots(queryParams, true);

  const filteredSpots: Spot[] = useMemo(() => spotsQuery.data?.data ?? [], [spotsQuery.data?.data]);

  const activeFilterCount =
    (searchFilters.type ? 1 : 0) +
    (searchFilters.vehicleSize ? 1 : 0) +
    (searchFilters.hasEv ? 1 : 0) +
    (searchFilters.maxHourlyPrice ? 1 : 0);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await spotsQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const handleUseGps = async () => {
    const resolved = await gps.fetchLocation();
    if (resolved) {
      setUserLocation({
        lat: resolved.lat,
        lng: resolved.lng,
        label: resolved.city || resolved.address || 'Current GPS',
      });
    } else if (gps.error) {
      Alert.alert('Location Error', gps.error);
    }
  };

  const handleWaitlistAlert = () => {
    createWaitlistMutation.mutate(
      {
        label: keyword.trim() || activeCoords.label,
        lat: activeCoords.lat,
        lng: activeCoords.lng,
        radiusKm: Math.min(25, searchFilters.radius),
        ...(searchFilters.vehicleSize ? { vehicleSize: searchFilters.vehicleSize } : {}),
        ...(searchFilters.hasEv ? { hasEv: true } : {}),
        ...(searchFilters.maxHourlyPrice ? { maxHourlyPrice: searchFilters.maxHourlyPrice } : {}),
      },
      {
        onSuccess: () => {
          Alert.alert(
            'Alert Created! 🔔',
            `We'll notify you as soon as a spot opens near ${keyword.trim() || activeCoords.label}.`
          );
        },
        onError: (err) => Alert.alert('Could Not Create Alert', getErrorMessage(err)),
      }
    );
  };

  const renderSpotCard = (spot: Spot) => {
    const coverPhoto = spot.photos?.[0];
    return (
      <Pressable
        key={spot.id}
        onPress={() => router.push(ROUTES.SPOT_DETAIL(spot.id) as Href)}
        style={({ pressed }) => [pressed && styles.pressed]}>
        <GradientCard style={styles.spotCard}>
          <View style={styles.spotRow}>
            <View style={styles.thumbWrap}>
              {coverPhoto ? (
                <Image source={{ uri: coverPhoto }} style={styles.thumb} contentFit="cover" />
              ) : (
                <LinearGradient colors={Gradients.brand} style={styles.thumbFallback}>
                  <Ionicons name="car-sport" size={24} color={Palette.white} />
                </LinearGradient>
              )}
              {spot.instantBook ? (
                <View style={styles.instantDot}>
                  <Ionicons name="flash" size={10} color={Palette.white} />
                </View>
              ) : null}
            </View>

            <View style={styles.flex}>
              <View style={styles.rowBetween}>
                <Text style={styles.spotTitle} numberOfLines={1}>
                  {spot.title}
                </Text>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={12} color={Palette.amber400} />
                  <Text style={styles.ratingText}>
                    {spot.ratingCount > 0 ? spot.ratingAvg.toFixed(1) : 'New'}
                  </Text>
                </View>
              </View>

              <Text style={styles.spotSub} numberOfLines={1}>
                {spot.societyName ? `${spot.societyName}, ` : ''}
                {spot.city}
                {spot.distanceKm !== undefined ? ` • ${formatDistance(spot.distanceKm)}` : ''}
              </Text>

              <View style={styles.cardFooter}>
                <View style={styles.tagRow}>
                  <View style={styles.miniChip}>
                    <Text style={styles.miniChipText}>{spot.type}</Text>
                  </View>
                  <View style={styles.miniChip}>
                    <Text style={styles.miniChipText}>
                      {spot.vehicleSize.replace('_', ' ')}
                    </Text>
                  </View>
                  {spot.hasEv ? (
                    <View style={[styles.miniChip, styles.evMiniChip]}>
                      <Ionicons name="flash" size={9} color={Palette.cyan400} />
                      <Text style={[styles.miniChipText, { color: Palette.cyan400 }]}>EV</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.priceText}>
                  {formatINR(spot.pricing?.hourly ?? spot.pricing?.daily ?? 0)}
                  <Text style={styles.priceUnit}>{spot.pricing?.hourly ? '/hr' : '/day'}</Text>
                </Text>
              </View>
            </View>
          </View>
        </GradientCard>
      </Pressable>
    );
  };

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        {/* Top Search Bar */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.HOME))}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <Ionicons name="arrow-back" size={20} color={Palette.ink} />
          </Pressable>

          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={Palette.spruce900} />
            <TextInput
              placeholder="Search area, society, landmark..."
              placeholderTextColor={Palette.inkMuted}
              value={keyword}
              onChangeText={setKeyword}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {keyword ? (
              <Pressable onPress={() => setKeyword('')}>
                <Ionicons name="close-circle" size={18} color={Palette.inkMuted} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={() => setShowFilters((prev) => !prev)}
            style={[styles.filterToggleBtn, activeFilterCount > 0 && styles.filterToggleActive]}>
            <Ionicons
              name="options-outline"
              size={20}
              color={activeFilterCount > 0 ? Palette.white : Palette.ink}
            />
            {activeFilterCount > 0 ? (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>

        {/* Active Location Strip */}
        <View style={styles.locStrip}>
          <View style={styles.locLeft}>
            <Ionicons
              name={userLocation ? 'navigate' : 'location'}
              size={14}
              color={Palette.emerald400}
            />
            <Text style={styles.locText} numberOfLines={1}>
              {debouncedKeyword
                ? `All cities matching "${debouncedKeyword}"`
                : userLocation
                  ? `${userLocation.label} • ${searchFilters.radius} km`
                  : gps.loading
                    ? 'Detecting your GPS location...'
                    : 'All Cities • Tap Use My GPS for nearby'}
            </Text>
          </View>
          <Pressable onPress={handleUseGps} disabled={gps.loading} style={styles.gpsChip}>
            {gps.loading ? (
              <ActivityIndicator size="small" color={Palette.cyan400} />
            ) : (
              <Ionicons name="locate" size={13} color={Palette.cyan400} />
            )}
            <Text style={styles.gpsChipText}>{userLocation ? 'Update GPS' : 'Use My GPS'}</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Palette.indigo400}
            />
          }>
          {/* Filter Panel */}
          {showFilters ? (
            <GradientCard style={styles.filterCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.filterTitle}>Filters</Text>
                <Pressable onPress={resetSearchFilters}>
                  <Text style={styles.resetText}>Reset all</Text>
                </Pressable>
              </View>

              <Text style={styles.groupLabel}>Distance Radius</Text>
              <View style={styles.chipWrap}>
                {RADIUS_OPTIONS.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => setSearchFilters({ radius: r })}
                    style={[styles.chip, searchFilters.radius === r && styles.chipActive]}>
                    <Text
                      style={[
                        styles.chipText,
                        searchFilters.radius === r && styles.chipTextActive,
                      ]}>
                      {r} km
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.groupLabel}>Spot Type</Text>
              <View style={styles.chipWrap}>
                {SPOT_TYPE_OPTIONS.map((opt) => {
                  const active = searchFilters.type === opt.value;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setSearchFilters({ type: opt.value })}
                      style={[styles.chip, active && styles.chipActive]}>
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.groupLabel}>Vehicle Size</Text>
              <View style={styles.chipWrap}>
                {VEHICLE_SIZE_OPTIONS.map((opt) => {
                  const active = searchFilters.vehicleSize === opt.value;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setSearchFilters({ vehicleSize: opt.value })}
                      style={[styles.chip, active && styles.chipActive]}>
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.groupLabel}>Max Price &amp; Amenities</Text>
              <View style={styles.chipWrap}>
                {PRICE_OPTIONS.map((opt) => {
                  const active = searchFilters.maxHourlyPrice === opt.value;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setSearchFilters({ maxHourlyPrice: opt.value })}
                      style={[styles.chip, active && styles.chipActive]}>
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
                <Pressable
                  onPress={() => setSearchFilters({ hasEv: searchFilters.hasEv ? undefined : true })}
                  style={[styles.chip, searchFilters.hasEv && styles.chipActiveEv]}>
                  <Ionicons
                    name="flash"
                    size={12}
                    color={searchFilters.hasEv ? Palette.white : Palette.cyan400}
                  />
                  <Text style={[styles.chipText, searchFilters.hasEv && styles.chipTextActive]}>
                    EV Only
                  </Text>
                </Pressable>
              </View>
            </GradientCard>
          ) : null}

          {/* Results Header */}
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Search Results</Text>
            <Text style={styles.countText}>
              {filteredSpots.length} {filteredSpots.length === 1 ? 'spot' : 'spots'}
            </Text>
          </View>

          {spotsQuery.isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Palette.indigo400} />
              <Text style={styles.mutedText}>Searching parking spots...</Text>
            </View>
          ) : filteredSpots.length === 0 ? (
            <GradientCard style={styles.emptyCard}>
              <Ionicons name="search-outline" size={32} color={Palette.indigo400} />
              <Text style={styles.emptyTitle}>No matching spots found</Text>
              <Text style={styles.emptySub}>
                Expand your radius, reset filters, or create a waitlist alert so we notify you when
                a spot opens here.
              </Text>
              <GradientButton
                title="Notify Me When Free"
                colors={Gradients.emerald}
                loading={createWaitlistMutation.isPending}
                onPress={handleWaitlistAlert}
                leftIcon={<Ionicons name="notifications-outline" size={18} color={Palette.white} />}
                style={styles.emptyBtn}
              />
            </GradientCard>
          ) : (
            <View style={styles.list}>{filteredSpots.map(renderSpotCard)}</View>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  backButton: {
    width: 36,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: Radii.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  searchInput: {
    flex: 1,
    color: Palette.ink,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  filterToggleBtn: {
    width: 38,
    height: 40,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterToggleActive: {
    backgroundColor: Palette.spruce900,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce700,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  filterBadgeText: { color: Palette.white, fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  locStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.sm,
  },
  locLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  locText: { color: Palette.inkSecondary, fontSize: FontSizes.xs, fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium},
  gpsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  gpsChipText: { color: Palette.spruce900, fontSize: 11, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.md,
  },
  filterCard: { padding: Spacing.md, gap: 10 },
  filterTitle: { color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  resetText: { color: Palette.spruce900, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  groupLabel: { color: Palette.inkMuted, fontSize: 11, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold, marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipActive: { backgroundColor: Palette.spruce900, borderColor: Palette.spruce900 },
  chipActiveEv: { backgroundColor: Palette.teal, borderColor: Palette.teal },
  chipText: { color: Palette.inkSecondary, fontSize: 11, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  chipTextActive: { color: Palette.white },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  countText: { color: Palette.inkMuted, fontSize: FontSizes.xs, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  centerState: { paddingVertical: 40, alignItems: 'center', gap: 10 },
  mutedText: { color: Palette.inkMuted, fontSize: FontSizes.sm },
  emptyCard: { alignItems: 'center', gap: 10, paddingVertical: Spacing.xl, paddingHorizontal: Spacing.base },
  emptyTitle: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  emptySub: { color: Palette.inkSecondary, fontSize: FontSizes.xs, textAlign: 'center', lineHeight: 18 },
  emptyBtn: { alignSelf: 'stretch', marginTop: 4 },
  list: { gap: 10 },
  spotCard: { padding: Spacing.md },
  spotRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumbWrap: { width: 78, height: 78, borderRadius: Radii.md, overflow: 'hidden', position: 'relative' },
  thumb: { width: '100%', height: '100%' },
  thumbFallback: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  instantDot: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 18,
    height: 18,
    borderRadius: Radii.full,
    backgroundColor: Palette.emerald600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotTitle: { flex: 1, color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  ratingText: { color: Palette.amber500, fontSize: 11, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  spotSub: { color: Palette.inkMuted, fontSize: 11, marginTop: 2 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 6,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, flex: 1 },
  miniChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceMuted,
  },
  evMiniChip: { backgroundColor: Palette.spruce50, borderWidth: 1, borderColor: Palette.spruceBorder },
  miniChipText: { color: Palette.inkSecondary, fontSize: 9, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  priceText: { color: Palette.spruce900, fontSize: FontSizes.base, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  priceUnit: { color: Palette.inkMuted, fontSize: 10, fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium},
  pressed: { opacity: 0.85 },
});
