import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientCard } from '@/components/common';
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
import { useDemandHeatmap, useHostAnalytics } from '@/hooks';
import { useAppStore } from '@/store';
import { formatINR } from '@/utils';

interface HostBadge {
  code: string;
  label: string;
}

interface HostAnalyticsPayload {
  hostBadges?: Array<HostBadge | string>;
  summary?: {
    totalSpots: number;
    totalCompletedBookings: number;
    totalEarned: number;
  };
  spots?: Array<{
    id: string;
    title: string;
    status: string;
    city: string;
    ratingAvg: number;
    ratingCount: number;
    totalBookings: number;
    completedBookings: number;
    totalEarned: number;
  }>;
}

interface HeatmapPayload {
  center?: { lat: number; lng: number };
  radiusKm?: number;
  cells?: Array<{
    lat: number;
    lng: number;
    spotCount: number;
    bookings30d: number;
    avgHourlyPrice: number | null;
    demandScore: number;
    heatLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  }>;
}

const HEAT_RADIUS_OPTIONS = [5, 10, 25] as const;

export default function HostAnalyticsScreen() {
  const userLocation = useAppStore((s) => s.userLocation);
  const [radius, setRadius] = useState<number>(10);
  const [refreshing, setRefreshing] = useState(false);

  const center = useMemo(
    () => userLocation,
    [userLocation]
  );

  const analyticsQuery = useHostAnalytics();
  const heatmapQuery = useDemandHeatmap(
    {
      lat: center?.lat ?? 0,
      lng: center?.lng ?? 0,
      radius,
      gridSizeKm: 2,
    },
    Boolean(center)
  );

  const analytics = analyticsQuery.data?.data as HostAnalyticsPayload | undefined;
  const heatmap = heatmapQuery.data?.data as HeatmapPayload | undefined;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([analyticsQuery.refetch(), heatmapQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  const getHeatColor = (level: 'HIGH' | 'MEDIUM' | 'LOW') => {
    if (level === 'HIGH') return { bg: Palette.dangerSoft, text: Palette.red500 };
    if (level === 'MEDIUM') return { bg: Palette.amberSoft, text: Palette.amber500 };
    return { bg: Palette.spruce50, text: Palette.spruce700 };
  };

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.HOME))}
            style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={Palette.ink} />
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.headerTitle}>Host Analytics</Text>
            <Text style={styles.headerSub}>Earnings performance &amp; demand insights</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Palette.emerald400}
            />
          }>
          {/* Summary Hero — Obsidian Pine */}
          <LinearGradient
            colors={Gradients.cardRail}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}>
            <Text style={styles.heroLabel}>Lifetime Completed Earnings</Text>
            <Text style={styles.heroValue}>{formatINR(analytics?.summary?.totalEarned ?? 0)}</Text>

            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{analytics?.summary?.totalSpots ?? 0}</Text>
                <Text style={styles.statLbl}>Listings</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statNum}>
                  {analytics?.summary?.totalCompletedBookings ?? 0}
                </Text>
                <Text style={styles.statLbl}>Completed</Text>
              </View>
            </View>

            {analytics?.hostBadges && analytics.hostBadges.length > 0 ? (
              <View style={styles.badgeRow}>
                {analytics.hostBadges.map((badge, idx) => {
                  const key = typeof badge === 'string' ? badge : badge.code || String(idx);
                  const label =
                    typeof badge === 'string'
                      ? badge.replace(/_/g, ' ')
                      : badge.label || badge.code.replace(/_/g, ' ');
                  return (
                    <View key={key} style={styles.hostBadge}>
                      <Ionicons name="ribbon-outline" size={11} color={Palette.amber400} />
                      <Text style={styles.hostBadgeText}>{label}</Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </LinearGradient>

          {/* Per-Spot Performance */}
          <Text style={styles.sectionTitle}>Listing Performance</Text>
          {analyticsQuery.isLoading ? (
            <ActivityIndicator color={Palette.emerald400} />
          ) : !analytics?.spots || analytics.spots.length === 0 ? (
            <GradientCard style={styles.card}>
              <Text style={styles.subText}>List a parking spot to start tracking analytics.</Text>
            </GradientCard>
          ) : (
            analytics.spots.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => router.push(ROUTES.HOST_SPOT(s.id) as Href)}>
                <GradientCard style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {s.title}
                    </Text>
                    <Text style={styles.earnText}>{formatINR(s.totalEarned)}</Text>
                  </View>
                  <Text style={styles.subText}>
                    {s.city} • {s.status.replace('_', ' ')}
                  </Text>
                  <View style={styles.rowBetween}>
                    <Text style={styles.metaText}>
                      {s.completedBookings}/{s.totalBookings} bookings completed
                    </Text>
                    <View style={styles.inlineRow}>
                      <Ionicons name="star" size={12} color={Palette.amber400} />
                      <Text style={styles.ratingText}>
                        {s.ratingCount > 0 ? s.ratingAvg.toFixed(1) : 'New'}
                      </Text>
                    </View>
                  </View>
                </GradientCard>
              </Pressable>
            ))
          )}

          {/* Local Demand Heatmap Grid */}
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Area Demand Heatmap</Text>
            <Text style={styles.subText} numberOfLines={1}>
              {center ? center.label : 'GPS location not set'}
            </Text>
          </View>

          <View style={styles.radiusRow}>
            {HEAT_RADIUS_OPTIONS.map((r) => (
              <Pressable
                key={r}
                onPress={() => setRadius(r)}
                style={[styles.radiusChip, radius === r && styles.radiusChipActive]}>
                <Text style={[styles.radiusText, radius === r && styles.radiusTextActive]}>
                  {r} km
                </Text>
              </Pressable>
            ))}
          </View>

          {!center ? (
            <GradientCard style={styles.card}>
              <Text style={styles.subText}>
                Enable GPS on Home or Search to see demand scores around your real location.
              </Text>
            </GradientCard>
          ) : heatmapQuery.isLoading ? (
            <ActivityIndicator color={Palette.spruce900} />
          ) : !heatmap?.cells || heatmap.cells.length === 0 ? (
            <GradientCard style={styles.card}>
              <Text style={styles.subText}>
                No active spots found within {radius} km of {center.label}. Try expanding the
                radius.
              </Text>
            </GradientCard>
          ) : (
            heatmap.cells.map((cell) => {
              const heat = getHeatColor(cell.heatLevel);
              return (
                <GradientCard key={`${cell.lat}-${cell.lng}`} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.cardTitle}>
                        Zone {cell.lat.toFixed(3)}, {cell.lng.toFixed(3)}
                      </Text>
                      <Text style={styles.subText}>
                        {cell.spotCount} spot{cell.spotCount === 1 ? '' : 's'} • {cell.bookings30d}{' '}
                        bookings (30d)
                      </Text>
                    </View>
                    <View style={[styles.heatPill, { backgroundColor: heat.bg }]}>
                      <Text style={[styles.heatText, { color: heat.text }]}>
                        {cell.heatLevel} ({cell.demandScore})
                      </Text>
                    </View>
                  </View>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${Math.max(8, cell.demandScore)}%`, backgroundColor: heat.text },
                      ]}
                    />
                  </View>
                  {cell.avgHourlyPrice ? (
                    <Text style={styles.metaText}>
                      Avg hourly rate: {formatINR(cell.avgHourlyPrice)}/hr
                    </Text>
                  ) : null}
                </GradientCard>
              );
            })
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
    gap: 12,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  headerTitle: { color: Palette.ink, fontSize: FontSizes.lg, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  headerSub: { color: Palette.inkMuted, fontSize: FontSizes.xs },
  scrollContent: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['2xl'], gap: Spacing.md },
  heroCard: {
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    gap: 10,
    borderWidth: 1,
    borderColor: Palette.railBorder,
  },
  heroLabel: { color: Palette.emerald400, fontSize: FontSizes.xs, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  heroValue: { color: Palette.white, fontSize: 32, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { color: Palette.white, fontSize: FontSizes.xl, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  statLbl: { color: Palette.railMuted, fontSize: 11 },
  statDivider: { width: 1, height: 28, backgroundColor: Palette.railBorder },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  hostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
  },
  hostBadgeText: { color: Palette.amber400, fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  sectionTitle: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold, marginTop: 4 },
  card: { padding: Spacing.base, gap: 6 },
  cardTitle: { color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold, flex: 1 },
  earnText: { color: Palette.spruce900, fontSize: FontSizes.base, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  subText: { color: Palette.inkMuted, fontSize: 11 },
  metaText: { color: Palette.inkSecondary, fontSize: 11 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { color: Palette.amber500, fontSize: 11, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  radiusRow: { flexDirection: 'row', gap: 8 },
  radiusChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  radiusChipActive: { backgroundColor: Palette.spruce900, borderColor: Palette.spruce900 },
  radiusText: { color: Palette.inkSecondary, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  radiusTextActive: { color: Palette.white },
  heatPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: Radii.full },
  heatText: { fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  barTrack: {
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceMuted,
    overflow: 'hidden',
    marginTop: 2,
  },
  barFill: { height: '100%', borderRadius: Radii.full },
});
