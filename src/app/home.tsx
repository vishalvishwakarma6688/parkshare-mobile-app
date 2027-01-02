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
  FontFamilies,
} from '@/constants';
import {
  useCurrentLocation,
  useHostDashboard,
  useLogout,
  useMySpots,
  useNotifications,
  useSearchSpots,
} from '@/hooks';
import { useAppStore, useAuthStore } from '@/store';
import type { Spot, SpotType } from '@/types';
import { formatDistance, formatINR } from '@/utils';

const FILTER_CHIPS: Array<{
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  apply: (current: { type?: SpotType; hasEv?: boolean }) => { type?: SpotType; hasEv?: boolean };
  isActive: (current: { type?: SpotType; hasEv?: boolean }) => boolean;
}> = [
  {
    key: 'all',
    label: 'All',
    icon: 'apps',
    apply: () => ({ type: undefined, hasEv: undefined }),
    isActive: (f) => !f.type && !f.hasEv,
  },
  {
    key: 'covered',
    label: 'Covered',
    icon: 'home',
    apply: (f) => ({ ...f, type: f.type === 'COVERED' ? undefined : 'COVERED' }),
    isActive: (f) => f.type === 'COVERED',
  },
  {
    key: 'basement',
    label: 'Basement',
    icon: 'layers',
    apply: (f) => ({ ...f, type: f.type === 'BASEMENT' ? undefined : 'BASEMENT' }),
    isActive: (f) => f.type === 'BASEMENT',
  },
  {
    key: 'ev',
    label: 'EV Ready',
    icon: 'flash',
    apply: (f) => ({ ...f, hasEv: f.hasEv ? undefined : true }),
    isActive: (f) => Boolean(f.hasEv),
  },
];

const RADIUS_OPTIONS = [3, 5, 10] as const;

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const activeMode = useAppStore((state) => state.activeMode);
  const setActiveMode = useAppStore((state) => state.setActiveMode);
  const userLocation = useAppStore((state) => state.userLocation);
  const locationHydrated = useAppStore((state) => state.locationHydrated);
  const hydrateLocation = useAppStore((state) => state.hydrateLocation);
  const setUserLocation = useAppStore((state) => state.setUserLocation);
  const searchFilters = useAppStore((state) => state.searchFilters);
  const setSearchFilters = useAppStore((state) => state.setSearchFilters);

  const gps = useCurrentLocation();
  const [refreshing, setRefreshing] = useState(false);

  // Hydrate last saved real GPS location immediately on launch
  useEffect(() => {
    if (!locationHydrated) {
      hydrateLocation();
    }
  }, [locationHydrated, hydrateLocation]);

  // Always refresh device GPS silently once after hydration so location stays live
  useEffect(() => {
    if (!locationHydrated) return;
    let active = true;
    gps.fetchLocation().then((resolved) => {
      if (!active || !resolved) return;
      setUserLocation({
        lat: resolved.lat,
        lng: resolved.lng,
        label:
          resolved.city ||
          resolved.address ||
          `${resolved.lat.toFixed(3)}, ${resolved.lng.toFixed(3)}`,
      });
    });
    return () => {
      active = false;
    };
  }, [locationHydrated, gps.fetchLocation, setUserLocation]);

  const locationLabel = userLocation
    ? userLocation.label
    : gps.loading
      ? 'Detecting location...'
      : gps.error
        ? 'Tap to enable GPS'
        : 'Tap to set location';

  // Role-based access: SEEKER sees only Find Parking, HOST sees only Host Mode, BOTH sees both tabs
  const canSeek = user?.role !== 'HOST';
  const canHost = user?.role !== 'SEEKER';
  const showModeSwitch = canSeek && canHost;
  const effectiveMode: 'SEEKER' | 'HOST' = !canHost
    ? 'SEEKER'
    : !canSeek
      ? 'HOST'
      : activeMode;

  useEffect(() => {
    if (!canHost && activeMode !== 'SEEKER') {
      setActiveMode('SEEKER');
    } else if (!canSeek && activeMode !== 'HOST') {
      setActiveMode('HOST');
    }
  }, [canSeek, canHost, activeMode, setActiveMode]);

  const searchParams = useMemo(
    () => ({
      lat: userLocation?.lat ?? 0,
      lng: userLocation?.lng ?? 0,
      radius: searchFilters.radius,
      ...(searchFilters.type ? { type: searchFilters.type } : {}),
      ...(searchFilters.hasEv ? { hasEv: true } : {}),
    }),
    [userLocation, searchFilters]
  );

  const spotsQuery = useSearchSpots(searchParams, effectiveMode === 'SEEKER' && Boolean(userLocation));
  const hostDashboardQuery = useHostDashboard();
  const mySpotsQuery = useMySpots();
  const notificationsQuery = useNotifications(true);
  const logoutMutation = useLogout();

  const unreadCount = Number(notificationsQuery.data?.meta?.unreadCount ?? 0);
  const spots: Spot[] = spotsQuery.data?.data ?? [];
  const mySpots: Spot[] = mySpotsQuery.data?.data ?? [];

  const hostDash = hostDashboardQuery.data?.data as
    | {
        spots?: { total: number; active: number; pendingApproval: number };
        bookings?: { pendingRequests: number; upcoming: number; active: number; completed: number };
        earnings?: { totalEarned: number; walletBalance: number };
      }
    | undefined;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        activeMode === 'SEEKER' ? spotsQuery.refetch() : Promise.resolve(),
        hostDashboardQuery.refetch(),
        mySpotsQuery.refetch(),
        notificationsQuery.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Do you want to sign out of ParkShare?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          logoutMutation.mutate(false, {
            onSettled: () => router.replace(ROUTES.WELCOME),
          });
        },
      },
    ]);
  };

  const handleComingSoon = (feature: string) => {
    Alert.alert(feature, `Next page to build: ${feature}.`);
  };

  const renderSpotCard = (spot: Spot, isHostCard = false) => {
    const coverPhoto = spot.photos?.[0];
    return (
      <Pressable
        key={spot.id}
        onPress={() =>
          router.push((isHostCard ? ROUTES.HOST_SPOT(spot.id) : ROUTES.SPOT_DETAIL(spot.id)) as Href)
        }
        style={({ pressed }) => [pressed && styles.pressed]}>
        <GradientCard style={styles.spotCard}>
          <View style={styles.spotImageWrap}>
            {coverPhoto ? (
              <Image source={{ uri: coverPhoto }} style={styles.spotImage} contentFit="cover" />
            ) : (
              <LinearGradient colors={Gradients.brand} style={styles.spotImagePlaceholder}>
                <Ionicons name="car-sport" size={28} color={Palette.white} />
              </LinearGradient>
            )}
            {spot.instantBook ? (
              <View style={styles.instantBadge}>
                <Ionicons name="flash" size={11} color={Palette.white} />
                <Text style={styles.instantBadgeText}>Instant</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.spotBody}>
            <View style={styles.spotTitleRow}>
              <Text style={styles.spotTitle} numberOfLines={1}>
                {spot.title}
              </Text>
              <View style={styles.ratingRow}>
                <Ionicons name="star" size={13} color={Palette.amber400} />
                <Text style={styles.ratingText}>
                  {spot.ratingCount > 0 ? spot.ratingAvg.toFixed(1) : 'New'}
                </Text>
              </View>
            </View>

            <Text style={styles.spotAddress} numberOfLines={1}>
              <Ionicons name="location-outline" size={12} color={Palette.slate400} />{' '}
              {spot.societyName ? `${spot.societyName}, ` : ''}
              {spot.city}
              {spot.distanceKm !== undefined ? ` • ${formatDistance(spot.distanceKm)}` : ''}
            </Text>

            <View style={styles.spotFooter}>
              <View style={styles.tagRow}>
                {isHostCard ? (
                  <View style={[styles.metaChip, spot.status === 'ACTIVE' && styles.evChip]}>
                    <Text
                      style={[
                        styles.metaChipText,
                        spot.status === 'ACTIVE' && { color: Palette.emerald400 },
                      ]}>
                      {spot.status.replace('_', ' ')}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.metaChip}>
                  <Text style={styles.metaChipText}>{spot.type}</Text>
                </View>
                {spot.hasEv ? (
                  <View style={[styles.metaChip, styles.evChip]}>
                    <Ionicons name="flash" size={10} color={Palette.cyan400} />
                    <Text style={[styles.metaChipText, { color: Palette.cyan400 }]}>EV</Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.priceText}>
                {formatINR(spot.pricing?.hourly ?? spot.pricing?.daily ?? 0)}
                <Text style={styles.priceUnit}>{spot.pricing?.hourly ? '/hr' : '/day'}</Text>
              </Text>
            </View>
          </View>
        </GradientCard>
      </Pressable>
    );
  };

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting} numberOfLines={1} ellipsizeMode="tail">
              Hi, {user?.name?.split(' ')[0] ?? 'there'} 👋
            </Text>
            <Pressable
              onPress={() => {
                gps.fetchLocation().then((resolved) => {
                  if (resolved) {
                    setUserLocation({
                      lat: resolved.lat,
                      lng: resolved.lng,
                      label: resolved.city || resolved.address || 'Current GPS',
                    });
                  }
                });
              }}
              style={styles.locationRow}>
              <Ionicons
                name={userLocation ? 'navigate' : 'location'}
                size={13}
                color={Palette.emerald400}
              />
              <Text style={styles.locationText} numberOfLines={1} ellipsizeMode="tail">
                {locationLabel}
              </Text>
            </Pressable>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => router.push(`${ROUTES.BOOKINGS}?as=seeker` as Href)}
              style={styles.iconActionBtn}>
              <Ionicons name="calendar-outline" size={20} color={Palette.ink} />
            </Pressable>

            <Pressable
              onPress={() => router.push(ROUTES.NOTIFICATIONS as Href)}
              style={styles.iconActionBtn}>
              <Ionicons name="notifications-outline" size={20} color={Palette.ink} />
              {unreadCount > 0 ? (
                <View style={styles.notifBadge}>
                  <Text style={styles.notifBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => router.push(ROUTES.PROFILE as Href)}
              style={styles.iconActionBtn}>
              <Ionicons name="person-outline" size={20} color={Palette.ink} />
            </Pressable>
          </View>
        </View>

        {/* Seeker / Host Mode Switch — only visible when role is BOTH / admin */}
        {showModeSwitch ? (
          <View style={styles.modeSwitchWrap}>
            <View style={styles.modeSwitch}>
              <Pressable
                onPress={() => setActiveMode('SEEKER')}
                style={[styles.modeTab, effectiveMode === 'SEEKER' && styles.modeTabActive]}>
                <Ionicons
                  name="search"
                  size={15}
                  color={effectiveMode === 'SEEKER' ? Palette.white : Palette.slate400}
                />
                <Text
                  style={[styles.modeTabText, effectiveMode === 'SEEKER' && styles.modeTabTextActive]}>
                  Find Parking
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setActiveMode('HOST')}
                style={[styles.modeTab, effectiveMode === 'HOST' && styles.modeTabActiveHost]}>
                <Ionicons
                  name="home"
                  size={15}
                  color={effectiveMode === 'HOST' ? Palette.white : Palette.slate400}
                />
                <Text
                  style={[styles.modeTabText, effectiveMode === 'HOST' && styles.modeTabTextActive]}>
                  Host Mode
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Palette.indigo400}
            />
          }>
          {effectiveMode === 'SEEKER' ? (
            <>
              {/* Search Bar Card */}
              <Pressable onPress={() => router.push(ROUTES.SEARCH as Href)}>
                <View style={styles.searchBar}>
                  <Ionicons name="search" size={18} color={Palette.spruce900} />
                  <Text
                    style={styles.searchPlaceholder}
                    numberOfLines={1}
                    ellipsizeMode="tail">
                    Search offices, metros, malls...
                  </Text>
                  <View style={styles.radiusBadge}>
                    <Text style={styles.radiusBadgeText}>{searchFilters.radius} km</Text>
                  </View>
                </View>
              </Pressable>

              {/* Radius Selector */}
              <View style={styles.radiusRow}>
                <Text style={styles.sectionHint}>Search radius:</Text>
                <View style={styles.radiusPills}>
                  {RADIUS_OPTIONS.map((r) => (
                    <Pressable
                      key={r}
                      onPress={() => setSearchFilters({ radius: r })}
                      style={[
                        styles.radiusPill,
                        searchFilters.radius === r && styles.radiusPillActive,
                      ]}>
                      <Text
                        style={[
                          styles.radiusPillText,
                          searchFilters.radius === r && styles.radiusPillTextActive,
                        ]}>
                        {r} km
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Filter Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}>
                {FILTER_CHIPS.map((chip) => {
                  const active = chip.isActive(searchFilters);
                  return (
                    <Pressable
                      key={chip.key}
                      onPress={() => setSearchFilters(chip.apply(searchFilters))}
                      style={[styles.filterChip, active && styles.filterChipActive]}>
                      <Ionicons
                        name={chip.icon}
                        size={14}
                        color={active ? Palette.white : Palette.slate300}
                      />
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {chip.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Spots Section */}
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Nearby Spots</Text>
                <Text style={styles.sectionCount}>
                  {spots.length} {spots.length === 1 ? 'spot' : 'spots'}
                </Text>
              </View>

              {!userLocation ? (
                <GradientCard style={styles.emptyCard}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="locate-outline" size={30} color={Palette.cyan400} />
                  </View>
                  <Text style={styles.emptyTitle}>
                    {gps.loading ? 'Detecting your location...' : 'Enable GPS for nearby spots'}
                  </Text>
                  <Text style={styles.emptySubtitle}>
                    Allow location access so we can show real parking bays right around you, or
                    search any city manually.
                  </Text>
                  <GradientButton
                    title={gps.loading ? 'Locating...' : 'Use My Current Location'}
                    loading={gps.loading}
                    onPress={() => {
                      gps.fetchLocation().then((resolved) => {
                        if (resolved) {
                          setUserLocation({
                            lat: resolved.lat,
                            lng: resolved.lng,
                            label:
                              resolved.city ||
                              resolved.address ||
                              `${resolved.lat.toFixed(3)}, ${resolved.lng.toFixed(3)}`,
                          });
                        }
                      });
                    }}
                    colors={Gradients.brand}
                    style={styles.emptyCta}
                  />
                </GradientCard>
              ) : spotsQuery.isLoading ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator color={Palette.indigo400} size="large" />
                  <Text style={styles.loadingText}>Finding safe parking nearby...</Text>
                </View>
              ) : spots.length === 0 ? (
                <GradientCard style={styles.emptyCard}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="car-outline" size={30} color={Palette.indigo400} />
                  </View>
                  <Text style={styles.emptyTitle}>No parking spots found yet</Text>
                  <Text style={styles.emptySubtitle}>
                    {canHost
                      ? 'Try expanding your radius, clearing filters, or switch to Host Mode to list the first spot in this area!'
                      : 'Try expanding your radius or clearing filters to explore more parking spots nearby.'}
                  </Text>
                  <GradientButton
                    title={canHost ? 'List a Spot & Earn' : 'Open Search & Filters'}
                    onPress={() =>
                      canHost ? setActiveMode('HOST') : router.push(ROUTES.SEARCH as Href)
                    }
                    colors={canHost ? Gradients.emerald : Gradients.brand}
                    style={styles.emptyCta}
                  />
                </GradientCard>
              ) : (
                <View style={styles.spotList}>{spots.map((spot) => renderSpotCard(spot, false))}</View>
              )}
            </>
          ) : (
            <>
              {/* Host Earnings Hero — Obsidian Pine signature card */}
              <LinearGradient
                colors={Gradients.cardRail}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.earningsCard}>
                <View style={styles.earningsHeader}>
                  <View>
                    <Text style={styles.earningsLabel}>Total Earned</Text>
                    <Text style={styles.earningsValue}>
                      {formatINR(hostDash?.earnings?.totalEarned ?? 0)}
                    </Text>
                  </View>
                  <View style={styles.walletPill}>
                    <Ionicons name="wallet-outline" size={14} color={Palette.emerald400} />
                    <Text style={styles.walletPillText}>
                      Wallet: {formatINR(hostDash?.earnings?.walletBalance ?? 0)}
                    </Text>
                  </View>
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{hostDash?.spots?.active ?? 0}</Text>
                    <Text style={styles.statLabel}>Active Spots</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{hostDash?.bookings?.pendingRequests ?? 0}</Text>
                    <Text style={styles.statLabel}>Requests</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statValue}>{hostDash?.bookings?.upcoming ?? 0}</Text>
                    <Text style={styles.statLabel}>Upcoming</Text>
                  </View>
                </View>
              </LinearGradient>

              {/* Quick Host Actions */}
              <GradientButton
                title="Add New Parking Spot"
                onPress={() => router.push(ROUTES.ADD_SPOT)}
                colors={Gradients.emerald}
                leftIcon={<Ionicons name="add-circle-outline" size={22} color={Palette.white} />}
              />

              <View style={styles.quickGrid}>
                {[
                  { icon: 'calendar-outline' as const, label: 'Bookings', color: Palette.indigo400, route: `${ROUTES.BOOKINGS}?as=host` },
                  { icon: 'wallet-outline' as const, label: 'Withdraw', color: Palette.emerald400, route: ROUTES.WALLET },
                  { icon: 'shield-checkmark-outline' as const, label: 'KYC Status', color: Palette.cyan400, route: `${ROUTES.KYC_VEHICLES}?tab=kyc` },
                  { icon: 'car-outline' as const, label: 'Vehicles', color: Palette.amber400, route: ROUTES.KYC_VEHICLES },
                ].map((action) => (
                  <Pressable
                    key={action.label}
                    onPress={() =>
                      action.route
                        ? router.push(action.route as Href)
                        : handleComingSoon(`${action.label} Screen`)
                    }
                    style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}>
                    <Ionicons name={action.icon} size={22} color={action.color} />
                    <Text style={styles.quickTileLabel}>{action.label}</Text>
                  </Pressable>
                ))}
              </View>

              {/* Analytics & Heatmap Shortcut */}
              <Pressable onPress={() => router.push(ROUTES.HOST_ANALYTICS as Href)}>
                <GradientCard style={{ padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Ionicons name="analytics-outline" size={20} color={Palette.spruce900} />
                    <View>
                      <Text style={{ color: Palette.ink, fontSize: 13, fontWeight: '700' }}>
                        Analytics &amp; Demand Heatmap
                      </Text>
                      <Text style={{ color: Palette.inkMuted, fontSize: 11 }}>
                        Spot performance, badges &amp; peak area scores
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Palette.inkMuted} />
                </GradientCard>
              </Pressable>

              {/* Host Listings */}
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>My Listings</Text>
                <Text style={styles.sectionCount}>{mySpots.length}</Text>
              </View>

              {mySpots.length === 0 ? (
                <GradientCard style={styles.emptyCard}>
                  <Ionicons name="home-outline" size={30} color={Palette.emerald400} />
                  <Text style={styles.emptyTitle}>No spots listed yet</Text>
                  <Text style={styles.emptySubtitle}>
                    Upload 3 photos, set your weekly availability and price, and start earning from
                    your empty parking spot in under 3 minutes.
                  </Text>
                </GradientCard>
              ) : (
                <View style={styles.spotList}>{mySpots.map((spot) => renderSpotCard(spot, true))}</View>
              )}
            </>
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
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
  },
  greeting: {
    color: Palette.ink,
    fontSize: FontSizes['2xl'],
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
    letterSpacing: -0.4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
    maxWidth: '100%',
  },
  locationText: {
    flexShrink: 1,
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  headerActions: {
    flexDirection: 'row',
    gap: 2,
    flexShrink: 0,
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.full,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: 1,
    right: 1,
    minWidth: 18,
    height: 18,
    borderRadius: Radii.full,
    backgroundColor: Palette.rose500,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  notifBadgeText: {
    color: Palette.white,
    fontSize: 10,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  modeSwitchWrap: {
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.md,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  modeTabActive: {
    backgroundColor: Palette.spruce900,
  },
  modeTabActiveHost: {
    backgroundColor: Palette.spruce900,
  },
  modeTabText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  modeTabTextActive: {
    color: Palette.white,
  },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.base,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.md,
    height: 48,
    borderRadius: Radii.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  searchPlaceholder: {
    flex: 1,
    color: Palette.inkMuted,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  radiusBadge: {
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  radiusBadgeText: {
    color: Palette.spruce900,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  radiusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHint: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  radiusPills: {
    flexDirection: 'row',
    gap: 8,
  },
  radiusPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surface,
  },
  radiusPillActive: {
    borderColor: Palette.spruce900,
    backgroundColor: Palette.spruce900,
  },
  radiusPillText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  radiusPillTextActive: {
    color: Palette.white,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.full,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  filterChipActive: {
    backgroundColor: Palette.spruce900,
    borderColor: Palette.spruce900,
  },
  filterChipText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  filterChipTextActive: {
    color: Palette.white,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    color: Palette.ink,
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  sectionCount: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  loadingWrap: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: Palette.inkMuted,
    fontSize: FontSizes.sm,
  },
  emptyCard: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: Palette.ink,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  emptySubtitle: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyCta: {
    alignSelf: 'stretch',
    marginTop: 6,
  },
  spotList: {
    gap: Spacing.md,
  },
  spotCard: {
    padding: 0,
    overflow: 'hidden',
  },
  spotImageWrap: {
    height: 140,
    position: 'relative',
  },
  spotImage: {
    width: '100%',
    height: '100%',
  },
  spotImagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instantBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Palette.emerald600,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  instantBadgeText: {
    color: Palette.white,
    fontSize: 10,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  spotBody: {
    padding: Spacing.base,
    gap: 6,
  },
  spotTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  spotTitle: {
    flex: 1,
    color: Palette.ink,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    color: Palette.amber500,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  spotAddress: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
  },
  spotFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.sm,
    backgroundColor: Palette.surfaceMuted,
  },
  evChip: {
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  metaChipText: {
    color: Palette.inkSecondary,
    fontSize: 10,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  priceText: {
    color: Palette.spruce900,
    fontSize: FontSizes.lg,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold
  },
  priceUnit: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  earningsCard: {
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.railBorder,
    gap: Spacing.lg,
    overflow: 'hidden',
  },
  earningsHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  earningsLabel: {
    color: Palette.railMuted,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  earningsValue: {
    color: Palette.white,
    fontSize: FontSizes['3xl'],
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
    marginTop: 2,
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.35)',
  },
  walletPillText: {
    color: Palette.emerald400,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: Radii.md,
    paddingVertical: 12,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: Palette.railBorder,
  },
  statValue: {
    color: Palette.white,
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold
  },
  statLabel: {
    color: Palette.railMuted,
    fontSize: FontSizes.xs,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  quickTile: {
    width: '47.5%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: Spacing.base,
    borderRadius: Radii.lg,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  quickTileLabel: {
    color: Palette.ink,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  pressed: {
    opacity: 0.85,
  },
});
