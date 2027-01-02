import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientButton, GradientCard } from '@/components/common';
import {
  FontSizes,
  FontWeights,
  Gradients,
  Palette,
  Radii,
  ROUTES,
  Spacing,
} from '@/constants';
import {
  useCancelPass,
  useDeleteWaitlist,
  useMyDisputes,
  useMyPasses,
  useMyWaitlist,
  useUpdatePass,
} from '@/hooks';
import type { MonthlyPass, WaitlistEntry } from '@/types';
import { formatDateTime, formatINR, getErrorMessage } from '@/utils';

type TabKey = 'passes' | 'waitlist' | 'disputes';

export default function PassesAlertsScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const initialTab: TabKey =
    params.tab === 'waitlist' || params.tab === 'disputes' ? params.tab : 'passes';

  const [tab, setTab] = useState<TabKey>(initialTab);
  const [refreshing, setRefreshing] = useState(false);

  const passesQuery = useMyPasses();
  const waitlistQuery = useMyWaitlist();
  const disputesQuery = useMyDisputes();

  const cancelPass = useCancelPass();
  const updatePass = useUpdatePass();
  const deleteWaitlist = useDeleteWaitlist();

  const passes: MonthlyPass[] = passesQuery.data?.data ?? [];
  const waitlist: WaitlistEntry[] = waitlistQuery.data?.data ?? [];
  const disputes = (disputesQuery.data?.data ?? []) as Array<{
    id: string;
    reason?: string;
    description?: string;
    status?: string;
    resolution?: string | null;
    createdAt?: string;
    booking?: { id: string; bookingCode: string };
  }>;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([passesQuery.refetch(), waitlistQuery.refetch(), disputesQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleCancelPass = (pass: MonthlyPass) => {
    Alert.alert(`Cancel Pass ${pass.passCode}?`, 'Auto-renewal will stop immediately.', [
      { text: 'Keep Pass', style: 'cancel' },
      {
        text: 'Cancel Pass',
        style: 'destructive',
        onPress: () =>
          cancelPass.mutate(pass.id, {
            onSuccess: () => Alert.alert('Pass Cancelled', `${pass.passCode} has been cancelled.`),
            onError: (err) => Alert.alert('Failed', getErrorMessage(err)),
          }),
      },
    ]);
  };

  const handleRemoveAlert = (entry: WaitlistEntry) => {
    Alert.alert('Remove Alert?', `Stop notifications for ${entry.label || 'this location'}?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () =>
          deleteWaitlist.mutate(entry.id, {
            onError: (err) => Alert.alert('Failed', getErrorMessage(err)),
          }),
      },
    ]);
  };

  const isLoading =
    (tab === 'passes' && passesQuery.isLoading) ||
    (tab === 'waitlist' && waitlistQuery.isLoading) ||
    (tab === 'disputes' && disputesQuery.isLoading);

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.PROFILE))}
            style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={Palette.white} />
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.headerTitle}>Passes, Alerts &amp; Disputes</Text>
            <Text style={styles.headerSub}>Manage recurring stays &amp; active requests</Text>
          </View>
        </View>

        {/* Segmented Tabs */}
        <View style={styles.tabWrap}>
          <View style={styles.tabBar}>
            {[
              { key: 'passes' as const, label: `Passes (${passes.length})` },
              { key: 'waitlist' as const, label: `Alerts (${waitlist.length})` },
              { key: 'disputes' as const, label: `Disputes (${disputes.length})` },
            ].map((item) => (
              <Pressable
                key={item.key}
                onPress={() => setTab(item.key)}
                style={[styles.tabBtn, tab === item.key && styles.tabBtnActive]}>
                <Text style={[styles.tabText, tab === item.key && styles.tabTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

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
          {isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={Palette.indigo400} />
            </View>
          ) : tab === 'passes' ? (
            passes.length === 0 ? (
              <GradientCard colors={['#151C2F', '#0F172A']} style={styles.emptyCard}>
                <Ionicons name="repeat-outline" size={30} color={Palette.indigo400} />
                <Text style={styles.emptyTitle}>No monthly passes yet</Text>
                <Text style={styles.emptySub}>
                  Book a monthly plan from any spot to manage renewals here.
                </Text>
                <GradientButton
                  title="Browse Spots"
                  colors={Gradients.brand}
                  onPress={() => router.push(ROUTES.SEARCH as Href)}
                />
              </GradientCard>
            ) : (
              passes.map((pass) => (
                <GradientCard key={pass.id} colors={['#151C2F', '#0F172A']} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.codeText}>{pass.passCode}</Text>
                    <View
                      style={[
                        styles.badge,
                        pass.status === 'ACTIVE' ? styles.badgeGreen : styles.badgeMuted,
                      ]}>
                      <Text
                        style={[
                          styles.badgeText,
                          pass.status === 'ACTIVE' ? styles.textGreen : styles.textMuted,
                        ]}>
                        {pass.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.titleText}>{pass.spot?.title ?? 'Monthly Parking Pass'}</Text>
                  <Text style={styles.subText}>
                    {formatDateTime(pass.currentStart)} → {formatDateTime(pass.currentEnd)}
                  </Text>
                  <View style={styles.rowBetween}>
                    <Text style={styles.priceText}>{formatINR(pass.monthlyAmount)}/mo</Text>
                    {pass.status === 'ACTIVE' ? (
                      <View style={styles.inlineRow}>
                        <Text style={styles.subText}>Auto-renew</Text>
                        <Switch
                          value={Boolean(pass.autoRenew)}
                          disabled={updatePass.isPending}
                          onValueChange={(nextVal) =>
                            updatePass.mutate(
                              { id: pass.id, payload: { autoRenew: nextVal } },
                              { onError: (err) => Alert.alert('Update Failed', getErrorMessage(err)) }
                            )
                          }
                          trackColor={{ false: Palette.slate700, true: Palette.emerald600 }}
                          thumbColor={Palette.white}
                        />
                      </View>
                    ) : (
                      <Text style={styles.subText}>
                        Auto-renew: {pass.autoRenew ? 'ON' : 'OFF'}
                      </Text>
                    )}
                  </View>
                  {pass.status === 'ACTIVE' ? (
                    <Pressable
                      onPress={() => handleCancelPass(pass)}
                      style={styles.dangerBtn}>
                      <Text style={styles.dangerText}>Cancel Pass</Text>
                    </Pressable>
                  ) : null}
                </GradientCard>
              ))
            )
          ) : tab === 'waitlist' ? (
            waitlist.length === 0 ? (
              <GradientCard colors={['#151C2F', '#0F172A']} style={styles.emptyCard}>
                <Ionicons name="notifications-outline" size={30} color={Palette.cyan400} />
                <Text style={styles.emptyTitle}>No waitlist alerts</Text>
                <Text style={styles.emptySub}>
                  Tap "Notify Me When Free" on Search when an area has no open spots.
                </Text>
                <GradientButton
                  title="Go to Search"
                  colors={Gradients.emerald}
                  onPress={() => router.push(ROUTES.SEARCH as Href)}
                />
              </GradientCard>
            ) : (
              waitlist.map((entry) => (
                <GradientCard key={entry.id} colors={['#151C2F', '#0F172A']} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.inlineRow}>
                      <Ionicons name="location-outline" size={16} color={Palette.cyan400} />
                      <Text style={styles.titleText}>{entry.label || 'Saved Area Alert'}</Text>
                    </View>
                    <Pressable onPress={() => handleRemoveAlert(entry)} style={styles.trashBtn}>
                      <Ionicons name="trash-outline" size={16} color={Palette.rose500} />
                    </Pressable>
                  </View>
                  <Text style={styles.subText}>
                    Radius: {entry.radiusKm} km
                    {entry.vehicleSize ? ` • ${entry.vehicleSize.replace('_', ' ')}` : ''}
                    {entry.hasEv ? ' • EV Required' : ''}
                    {entry.maxHourlyPrice ? ` • ≤ ₹${entry.maxHourlyPrice}/hr` : ''}
                  </Text>
                </GradientCard>
              ))
            )
          ) : disputes.length === 0 ? (
            <GradientCard colors={['#151C2F', '#0F172A']} style={styles.emptyCard}>
              <Ionicons name="shield-checkmark-outline" size={30} color={Palette.emerald400} />
              <Text style={styles.emptyTitle}>No disputes raised</Text>
              <Text style={styles.emptySub}>
                If a booking issue ever occurs, raise a dispute directly from Booking Detail.
              </Text>
            </GradientCard>
          ) : (
            disputes.map((dispute) => (
              <GradientCard key={dispute.id} colors={['#151C2F', '#0F172A']} style={styles.card}>
                <Pressable
                  onPress={() =>
                    dispute.booking?.id &&
                    router.push(ROUTES.BOOKING_DETAIL(dispute.booking.id) as Href)
                  }
                  style={{ gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.codeText}>
                      {dispute.booking?.bookingCode ?? 'Booking'}
                    </Text>
                    <View style={[styles.badge, styles.badgeAmber]}>
                      <Text style={[styles.badgeText, styles.textAmber]}>
                        {dispute.status ?? 'OPEN'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.titleText}>
                    {(dispute.reason ?? 'DISPUTE').replace(/_/g, ' ')}
                  </Text>
                  {dispute.description ? (
                    <Text style={styles.subText}>{dispute.description}</Text>
                  ) : null}
                  {dispute.resolution ? (
                    <View style={styles.resolutionBox}>
                      <Text style={styles.resolutionLabel}>Admin Resolution:</Text>
                      <Text style={styles.resolutionText}>{dispute.resolution}</Text>
                    </View>
                  ) : null}
                  {dispute.createdAt ? (
                    <Text style={styles.dateText}>{formatDateTime(dispute.createdAt)}</Text>
                  ) : null}
                </Pressable>
              </GradientCard>
            ))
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
  center: { paddingVertical: 48, alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: Palette.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: Palette.white, fontSize: FontSizes.lg, fontWeight: FontWeights.extrabold },
  headerSub: { color: Palette.slate400, fontSize: FontSizes.xs },
  tabWrap: { paddingHorizontal: Spacing.base, marginBottom: Spacing.sm },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.slate700,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radii.lg,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: Palette.indigo600 },
  tabText: { color: Palette.slate400, fontSize: 11, fontWeight: FontWeights.bold },
  tabTextActive: { color: Palette.white },
  scrollContent: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['2xl'], gap: Spacing.md },
  card: { padding: Spacing.base, gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  codeText: { color: Palette.slate300, fontSize: FontSizes.xs, fontWeight: FontWeights.bold },
  titleText: { color: Palette.white, fontSize: FontSizes.sm, fontWeight: FontWeights.bold },
  subText: { color: Palette.slate400, fontSize: FontSizes.xs, lineHeight: 17 },
  dateText: { color: Palette.slate500, fontSize: 10 },
  priceText: { color: Palette.emerald400, fontSize: FontSizes.base, fontWeight: FontWeights.extrabold },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radii.full },
  badgeGreen: { backgroundColor: 'rgba(16, 185, 129, 0.18)' },
  badgeAmber: { backgroundColor: 'rgba(245, 158, 11, 0.18)' },
  badgeMuted: { backgroundColor: 'rgba(148, 163, 184, 0.18)' },
  badgeText: { fontSize: 10, fontWeight: FontWeights.bold },
  textGreen: { color: Palette.emerald400 },
  textAmber: { color: Palette.amber400 },
  textMuted: { color: Palette.slate400 },
  dangerBtn: {
    marginTop: 4,
    height: 36,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerText: { color: Palette.rose500, fontSize: FontSizes.xs, fontWeight: FontWeights.bold },
  trashBtn: { padding: 6 },
  resolutionBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: Radii.md,
    padding: 8,
    gap: 2,
  },
  resolutionLabel: { color: Palette.emerald400, fontSize: 10, fontWeight: FontWeights.bold },
  resolutionText: { color: Palette.slate200, fontSize: 11 },
  emptyCard: { alignItems: 'center', gap: 10, paddingVertical: Spacing.xl },
  emptyTitle: { color: Palette.white, fontSize: FontSizes.base, fontWeight: FontWeights.bold },
  emptySub: { color: Palette.slate400, fontSize: FontSizes.xs, textAlign: 'center', lineHeight: 18 },
});
