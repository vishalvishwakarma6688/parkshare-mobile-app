import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import React, { useMemo, useState } from 'react';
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
import { GradientCard } from '@/components/common';
import {
  BOOKING_STATUS,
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
  useAcceptBooking,
  useBookings,
  useCancelBooking,
  useCheckIn,
  useCheckOut,
  useConfirmCheckOut,
  useDeclineBooking,
  useTriggerSos,
} from '@/hooks';
import { useAppStore } from '@/store';
import type { Booking } from '@/types';
import { formatDateTime, formatINR, getErrorMessage } from '@/utils';

type ViewRole = 'seeker' | 'host';

const STATUS_BADGE: Record<string, { bg: string; color: string; label: string }> = {
  [BOOKING_STATUS.PENDING_PAYMENT]: { bg: Palette.amberSoft, color: Palette.amber500, label: 'Payment Pending' },
  [BOOKING_STATUS.PENDING_HOST_APPROVAL]: { bg: Palette.amberSoft, color: Palette.amber500, label: 'Awaiting Host' },
  [BOOKING_STATUS.CONFIRMED]: { bg: Palette.infoSoft, color: Palette.info, label: 'Confirmed' },
  [BOOKING_STATUS.CHECKED_IN]: { bg: '#CCFBF1', color: Palette.teal, label: 'Parked' },
  [BOOKING_STATUS.CHECKED_OUT]: { bg: Palette.surfaceMuted, color: Palette.inkSecondary, label: 'Checked Out' },
  [BOOKING_STATUS.COMPLETED]: { bg: Palette.spruce50, color: Palette.spruce700, label: 'Completed' },
  [BOOKING_STATUS.CANCELLED_BY_SEEKER]: { bg: Palette.dangerSoft, color: Palette.red500, label: 'Cancelled' },
  [BOOKING_STATUS.CANCELLED_BY_HOST]: { bg: Palette.dangerSoft, color: Palette.red500, label: 'Host Cancelled' },
  [BOOKING_STATUS.EXPIRED]: { bg: Palette.surfaceMuted, color: Palette.inkMuted, label: 'Expired' },
  [BOOKING_STATUS.DISPUTED]: { bg: Palette.dangerSoft, color: Palette.red500, label: 'Disputed' },
};

const FILTER_CHIPS: Array<{ key: string; label: string; status?: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING_HOST_APPROVAL', label: 'Pending', status: BOOKING_STATUS.PENDING_HOST_APPROVAL },
  { key: 'CONFIRMED', label: 'Confirmed', status: BOOKING_STATUS.CONFIRMED },
  { key: 'CHECKED_IN', label: 'Parked', status: BOOKING_STATUS.CHECKED_IN },
  { key: 'COMPLETED', label: 'Completed', status: BOOKING_STATUS.COMPLETED },
];

export default function BookingsScreen() {
  const params = useLocalSearchParams<{ as?: string }>();
  const activeMode = useAppStore((state) => state.activeMode);

  const initialRole: ViewRole =
    params.as === 'host' || params.as === 'seeker'
      ? params.as
      : activeMode === 'HOST'
        ? 'host'
        : 'seeker';

  const [viewRole, setViewRole] = useState<ViewRole>(initialRole);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const activeFilterStatus = useMemo(
    () => FILTER_CHIPS.find((c) => c.key === statusFilter)?.status,
    [statusFilter]
  );

  const bookingsQuery = useBookings(viewRole, activeFilterStatus);
  const acceptMutation = useAcceptBooking();
  const declineMutation = useDeclineBooking();
  const cancelMutation = useCancelBooking();
  const checkInMutation = useCheckIn();
  const checkOutMutation = useCheckOut();
  const confirmCheckOutMutation = useConfirmCheckOut();
  const sosMutation = useTriggerSos();

  const bookings: Booking[] = bookingsQuery.data?.data ?? [];

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await bookingsQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const handleAccept = (booking: Booking) => {
    acceptMutation.mutate(booking.id, {
      onSuccess: () => Alert.alert('Accepted', `Booking ${booking.bookingCode} is now confirmed.`),
      onError: (err) => Alert.alert('Error', getErrorMessage(err)),
    });
  };

  const handleDecline = (booking: Booking) => {
    Alert.alert('Decline Request', `Decline booking ${booking.bookingCode}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: () =>
          declineMutation.mutate(booking.id, {
            onError: (err) => Alert.alert('Error', getErrorMessage(err)),
          }),
      },
    ]);
  };

  const handleCancel = (booking: Booking) => {
    const message =
      viewRole === 'host'
        ? 'Host cancellations issue a 100% refund to the seeker and add ranking penalty points.'
        : 'Refund depends on timing (>24h: 100%, 2–24h: 50%, <2h: deposit only).';

    Alert.alert(`Cancel ${booking.bookingCode}?`, message, [
      { text: 'Keep Booking', style: 'cancel' },
      {
        text: 'Cancel Booking',
        style: 'destructive',
        onPress: () =>
          cancelMutation.mutate(
            { id: booking.id, reason: `Cancelled by ${viewRole} via mobile app` },
            {
              onSuccess: (res) => {
                const refund = (res.data.refund as { refundAmount?: number })?.refundAmount ?? 0;
                Alert.alert('Cancelled', `Refund calculated: ${formatINR(refund)}`);
              },
              onError: (err) => Alert.alert('Cannot Cancel', getErrorMessage(err)),
            }
          ),
      },
    ]);
  };

  const handleCheckIn = (booking: Booking) => {
    checkInMutation.mutate(
      { id: booking.id, payload: { otp: booking.checkInOtp ?? undefined } },
      {
        onSuccess: () => Alert.alert('Checked In!', `Welcome! Enjoy your parking at ${booking.spot?.title ?? 'spot'}.`),
        onError: (err) => Alert.alert('Check-In Failed', getErrorMessage(err)),
      }
    );
  };

  const handleCheckOut = (booking: Booking) => {
    checkOutMutation.mutate(
      { id: booking.id, payload: {} },
      {
        onSuccess: (res) => {
          const overstay = res.data.overstayAmount ?? 0;
          Alert.alert(
            'Checked Out',
            overstay > 0
              ? `Check-out complete. Overstay fee: ${formatINR(overstay)}.`
              : 'Check-out complete! Awaiting host confirmation (auto-confirms in 30 min).'
          );
        },
        onError: (err) => Alert.alert('Check-Out Failed', getErrorMessage(err)),
      }
    );
  };

  const handleConfirmCheckOut = (booking: Booking) => {
    confirmCheckOutMutation.mutate(booking.id, {
      onSuccess: () =>
        Alert.alert(
          'Payout Released!',
          `${formatINR(booking.hostPayout + (booking.overstayAmount || 0))} credited to your wallet.`
        ),
      onError: (err) => Alert.alert('Error', getErrorMessage(err)),
    });
  };

  const handleSos = (booking: Booking) => {
    Alert.alert('Emergency SOS', `Send an urgent SOS alert to ParkShare support for ${booking.bookingCode}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send SOS',
        style: 'destructive',
        onPress: () =>
          sosMutation.mutate(
            { id: booking.id, payload: { note: 'Emergency triggered from mobile bookings screen' } },
            {
              onSuccess: () => Alert.alert('SOS Sent', 'Our support team has been alerted immediately.'),
              onError: (err) => Alert.alert('Error', getErrorMessage(err)),
            }
          ),
      },
    ]);
  };

  const renderBookingCard = (booking: Booking) => {
    const badge = STATUS_BADGE[booking.status] ?? {
      bg: 'rgba(148, 163, 184, 0.18)',
      color: Palette.slate300,
      label: booking.status,
    };

    const isPendingHost = booking.status === BOOKING_STATUS.PENDING_HOST_APPROVAL;
    const isConfirmed = booking.status === BOOKING_STATUS.CONFIRMED;
    const isCheckedIn = booking.status === BOOKING_STATUS.CHECKED_IN;
    const isCheckedOut = booking.status === BOOKING_STATUS.CHECKED_OUT;

    return (
      <GradientCard key={booking.id} style={styles.bookingCard}>
        <Pressable
          onPress={() => router.push(ROUTES.BOOKING_DETAIL(booking.id) as Href)}
          style={({ pressed }) => [pressed && styles.pressed, { gap: 10 }]}>
          {/* Top Row */}
          <View style={styles.rowBetween}>
            <Text style={styles.codeText}>{booking.bookingCode}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                <Text style={[styles.statusText, { color: badge.color }]}>{badge.label}</Text>
              </View>
              <Ionicons name="chevron-forward" size={14} color={Palette.slate400} />
            </View>
          </View>

          {/* Spot Info */}
          <Text style={styles.spotTitle} numberOfLines={1}>
            {booking.spot?.title ?? 'Parking Spot'}
          </Text>
          <Text style={styles.metaText} numberOfLines={1}>
            <Ionicons name="time-outline" size={12} color={Palette.slate400} />{' '}
            {formatDateTime(booking.startTime)} → {formatDateTime(booking.endTime)}
          </Text>

          {/* Vehicle & Amount Row */}
          <View style={styles.infoFooter}>
            <View style={styles.vehiclePill}>
              <Ionicons name="car-outline" size={13} color={Palette.cyan400} />
              <Text style={styles.vehicleText}>{booking.vehicle?.plateNo ?? booking.bookingType}</Text>
            </View>

            <View style={styles.amountCol}>
              <Text style={styles.amountLabel}>{viewRole === 'host' ? 'Your Payout' : 'Total'}</Text>
              <Text style={styles.amountValue}>
                {formatINR(viewRole === 'host' ? booking.hostPayout : booking.totalAmount)}
              </Text>
            </View>
          </View>
        </Pressable>

        {/* Driver & Vehicle Details for Host Review */}
        {viewRole === 'host' && (booking.seeker || booking.vehicle) ? (
          <View style={styles.reviewBox}>
            {booking.seeker ? (
              <View style={styles.reviewRow}>
                <View style={styles.reviewIdentity}>
                  <Ionicons name="person-circle-outline" size={16} color={Palette.indigo400} />
                  <Text style={styles.reviewName} numberOfLines={1}>
                    {booking.seeker.name || 'Driver'}
                  </Text>
                </View>
                <View style={styles.trustChip}>
                  <Ionicons name="shield-checkmark-outline" size={11} color={Palette.emerald400} />
                  <Text style={styles.trustChipText}>
                    {booking.seeker.trustLevel.replace('_', ' ')}
                  </Text>
                </View>
              </View>
            ) : null}

            {booking.vehicle ? (
              <View style={styles.reviewVehicleRow}>
                <Ionicons name="car-sport-outline" size={14} color={Palette.cyan400} />
                <Text style={styles.reviewVehicleText} numberOfLines={1}>
                  {[
                    booking.vehicle.makeModel,
                    booking.vehicle.type.replace('_', ' '),
                    booking.vehicle.color,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
                {booking.vehicle.verified ? (
                  <View style={styles.rcVerifiedChip}>
                    <Ionicons name="checkmark-circle" size={11} color={Palette.emerald400} />
                    <Text style={styles.rcVerifiedText}>RC</Text>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Check-In OTP Banner for Confirmed Seeker Bookings */}
        {viewRole === 'seeker' && isConfirmed && booking.checkInOtp ? (
          <View style={styles.otpStrip}>
            <Ionicons name="key-outline" size={15} color={Palette.cyan400} />
            <Text style={styles.otpLabel}>Check-in OTP:</Text>
            <Text style={styles.otpCode}>{booking.checkInOtp}</Text>
          </View>
        ) : null}

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() =>
              router.push(
                `${ROUTES.CHAT(booking.id)}?bookingCode=${encodeURIComponent(booking.bookingCode)}` as Href
              )
            }
            style={[styles.actionBtn, styles.btnChat]}>
            <Ionicons name="chatbubble-outline" size={15} color={Palette.spruce900} />
            <Text style={styles.chatBtnText}>Chat</Text>
          </Pressable>

          {viewRole === 'seeker' && isConfirmed ? (
            <>
              <Pressable onPress={() => handleCheckIn(booking)} style={[styles.actionBtn, styles.btnPrimary]}>
                <Ionicons name="enter-outline" size={16} color={Palette.white} />
                <Text style={styles.actionBtnText}>Check In</Text>
              </Pressable>
              <Pressable onPress={() => handleCancel(booking)} style={[styles.actionBtn, styles.btnGhostDanger]}>
                <Text style={styles.dangerText}>Cancel</Text>
              </Pressable>
            </>
          ) : null}

          {viewRole === 'seeker' && isCheckedIn ? (
            <>
              <Pressable onPress={() => handleCheckOut(booking)} style={[styles.actionBtn, styles.btnIndigo]}>
                <Ionicons name="exit-outline" size={16} color={Palette.white} />
                <Text style={styles.actionBtnText}>Check Out</Text>
              </Pressable>
              <Pressable onPress={() => handleSos(booking)} style={[styles.actionBtn, styles.btnGhostDanger]}>
                <Ionicons name="warning-outline" size={15} color={Palette.rose500} />
                <Text style={styles.dangerText}>SOS</Text>
              </Pressable>
            </>
          ) : null}

          {viewRole === 'seeker' && isPendingHost ? (
            <Pressable onPress={() => handleCancel(booking)} style={[styles.actionBtn, styles.btnGhostDanger]}>
              <Text style={styles.dangerText}>Cancel Request</Text>
            </Pressable>
          ) : null}

          {viewRole === 'host' && isPendingHost ? (
            <>
              <Pressable onPress={() => handleAccept(booking)} style={[styles.actionBtn, styles.btnPrimary]}>
                <Ionicons name="checkmark" size={16} color={Palette.white} />
                <Text style={styles.actionBtnText}>Accept</Text>
              </Pressable>
              <Pressable onPress={() => handleDecline(booking)} style={[styles.actionBtn, styles.btnGhostDanger]}>
                <Text style={styles.dangerText}>Decline</Text>
              </Pressable>
            </>
          ) : null}

          {viewRole === 'host' && isCheckedOut ? (
            <Pressable
              onPress={() => handleConfirmCheckOut(booking)}
              style={[styles.actionBtn, styles.btnPrimary, styles.btnWide]}>
              <Ionicons name="wallet-outline" size={15} color={Palette.white} />
              <Text
                style={styles.actionBtnText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}>
                Confirm &amp; Release Payout
              </Text>
            </Pressable>
          ) : null}

          {viewRole === 'host' && isConfirmed ? (
            <Pressable onPress={() => handleCancel(booking)} style={[styles.actionBtn, styles.btnGhostDanger]}>
              <Text style={styles.dangerText}>Cancel Booking</Text>
            </Pressable>
          ) : null}
        </View>
      </GradientCard>
    );
  };

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.HOME))}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <Ionicons name="arrow-back" size={20} color={Palette.ink} />
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.headerTitle}>My Bookings</Text>
            <Text style={styles.headerSub}>Manage stays, check-ins &amp; host requests</Text>
          </View>
        </View>

        {/* Seeker / Host Role Switch */}
        <View style={styles.switchWrap}>
          <View style={styles.switchBar}>
            <Pressable
              onPress={() => setViewRole('seeker')}
              style={[styles.switchTab, viewRole === 'seeker' && styles.switchTabActive]}>
              <Ionicons
                name="car-outline"
                size={15}
                color={viewRole === 'seeker' ? Palette.white : Palette.slate400}
              />
              <Text style={[styles.switchText, viewRole === 'seeker' && styles.switchTextActive]}>
                My Stays
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setViewRole('host')}
              style={[styles.switchTab, viewRole === 'host' && styles.switchTabActiveHost]}>
              <Ionicons
                name="home-outline"
                size={15}
                color={viewRole === 'host' ? Palette.white : Palette.slate400}
              />
              <Text style={[styles.switchText, viewRole === 'host' && styles.switchTextActive]}>
                Host Requests
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Status Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
          style={styles.chipsScroll}>
          {FILTER_CHIPS.map((chip) => {
            const active = statusFilter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => setStatusFilter(chip.key)}
                style={[styles.chip, active && styles.chipActive]}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{chip.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Bookings List */}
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
          {bookingsQuery.isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Palette.indigo400} />
              <Text style={styles.mutedText}>Loading bookings...</Text>
            </View>
          ) : bookings.length === 0 ? (
            <GradientCard style={styles.emptyCard}>
              <Ionicons name="calendar-outline" size={32} color={Palette.indigo400} />
              <Text style={styles.emptyTitle}>
                {viewRole === 'host' ? 'No booking requests yet' : 'No bookings found'}
              </Text>
              <Text style={styles.emptySub}>
                {viewRole === 'host'
                  ? 'Bookings for your listed spots will appear here.'
                  : 'Find a safe spot nearby and book in under 60 seconds.'}
              </Text>
            </GradientCard>
          ) : (
            <View style={styles.list}>{bookings.map(renderBookingCard)}</View>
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
  backButton: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  headerTitle: {
    color: Palette.ink,
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold
  },
  headerSub: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
  },
  switchWrap: {
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.sm,
  },
  switchBar: {
    flexDirection: 'row',
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 4,
    gap: 4,
  },
  switchTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  switchTabActive: { backgroundColor: Palette.spruce900 },
  switchTabActiveHost: { backgroundColor: Palette.spruce900 },
  switchText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  switchTextActive: { color: Palette.white },
  chipsScroll: { flexGrow: 0, marginBottom: Spacing.sm },
  chipsRow: {
    paddingHorizontal: Spacing.base,
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
  },
  chipActive: {
    backgroundColor: Palette.spruce900,
    borderColor: Palette.spruce900,
  },
  chipText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  chipTextActive: { color: Palette.white },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingTop: 4,
    paddingBottom: Spacing['2xl'],
  },
  list: { gap: Spacing.md },
  bookingCard: {
    padding: Spacing.base,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold,
    letterSpacing: 0.4,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  statusText: {
    fontSize: 10,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  spotTitle: {
    color: Palette.ink,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  metaText: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
  },
  infoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  vehiclePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceMuted,
  },
  vehicleText: {
    color: Palette.ink,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  amountCol: { alignItems: 'flex-end' },
  amountLabel: { color: Palette.inkMuted, fontSize: 10 },
  amountValue: {
    color: Palette.spruce900,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold
  },
  otpStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  otpLabel: { color: Palette.inkSecondary, fontSize: FontSizes.xs },
  otpCode: {
    color: Palette.spruce900,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
    letterSpacing: 1.5,
  },
  reviewBox: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  reviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reviewName: {
    flex: 1,
    color: Palette.ink,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
  },
  trustChipText: {
    color: Palette.spruce700,
    fontSize: 9,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  reviewVehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reviewVehicleText: {
    flex: 1,
    color: Palette.inkSecondary,
    fontSize: 11,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  rcVerifiedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
  },
  rcVerifiedText: {
    color: Palette.spruce700,
    fontSize: 9,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  actionBtn: {
    flex: 1,
    minHeight: 36,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  btnWide: {
    flex: 2.2,
  },
  btnPrimary: { backgroundColor: Palette.spruce900 },
  btnIndigo: { backgroundColor: Palette.teal },
  btnChat: {
    flex: 0.75,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  chatBtnText: {
    color: Palette.spruce900,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  btnGhostDanger: {
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: Palette.dangerBorder,
  },
  actionBtnText: {
    color: Palette.white,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  dangerText: {
    color: Palette.red500,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  centerState: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  mutedText: { color: Palette.inkMuted, fontSize: FontSizes.sm },
  emptyCard: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: Spacing.xl,
  },
  emptyTitle: {
    color: Palette.ink,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  emptySub: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    textAlign: 'center',
    lineHeight: 18,
  },
  pressed: { opacity: 0.8 },
});
