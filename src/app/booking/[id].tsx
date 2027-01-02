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
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientButton, GradientCard } from '@/components/common';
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
  useBookingDetail,
  useBookingInvoice,
  useCancelBooking,
  useCheckIn,
  useCheckInPass,
  useCheckOut,
  useConfirmCheckOut,
  useDeclineBooking,
  useExtendBooking,
  useLogEvSession,
  useOpenDispute,
  useSubmitInsuranceClaim,
  useSubmitReview,
  useTriggerSos,
  useVerifyQr,
} from '@/hooks';
import { useAuthStore } from '@/store';
import { formatDateTime, formatINR, getErrorMessage } from '@/utils';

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

const DISPUTE_REASONS = [
  'SPOT_OCCUPIED',
  'VEHICLE_BLOCKED',
  'DAMAGE',
  'OVERSTAY',
  'RUDE_BEHAVIOUR',
  'OTHER',
] as const;

const INCIDENT_TYPES = ['SCRATCH', 'DENT', 'THEFT', 'THIRD_PARTY_DAMAGE'] as const;
const EXTEND_HOURS = [1, 2, 4] as const;

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = id ?? '';
  const currentUser = useAuthStore((s) => s.user);

  const detailQuery = useBookingDetail(bookingId);
  const booking = detailQuery.data?.data;

  const isHost = Boolean(booking && currentUser && booking.spot?.hostId === currentUser.id);
  const isSeeker = Boolean(booking && currentUser && booking.seekerId === currentUser.id);

  const canShowPass = Boolean(
    booking &&
      (booking.status === BOOKING_STATUS.CONFIRMED || booking.status === BOOKING_STATUS.CHECKED_IN)
  );
  const passQuery = useCheckInPass(canShowPass ? bookingId : '');
  const invoiceQuery = useBookingInvoice(bookingId);

  const acceptMutation = useAcceptBooking();
  const declineMutation = useDeclineBooking();
  const cancelMutation = useCancelBooking();
  const checkInMutation = useCheckIn();
  const checkOutMutation = useCheckOut();
  const confirmCheckOutMutation = useConfirmCheckOut();
  const extendMutation = useExtendBooking();
  const verifyQrMutation = useVerifyQr();
  const evMutation = useLogEvSession();
  const reviewMutation = useSubmitReview();
  const disputeMutation = useOpenDispute();
  const claimMutation = useSubmitInsuranceClaim();
  const sosMutation = useTriggerSos();

  const [refreshing, setRefreshing] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [activeTool, setActiveTool] = useState<'NONE' | 'EV' | 'DISPUTE' | 'CLAIM'>('NONE');

  // Form states
  const [kwh, setKwh] = useState('');
  const [meterRef, setMeterRef] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [disputeReason, setDisputeReason] = useState<(typeof DISPUTE_REASONS)[number]>('SPOT_OCCUPIED');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [incidentType, setIncidentType] = useState<(typeof INCIDENT_TYPES)[number]>('SCRATCH');
  const [claimDesc, setClaimDesc] = useState('');
  const [claimAmount, setClaimAmount] = useState('');

  const passData = passQuery.data?.data;
  const invoiceData = invoiceQuery.data?.data as
    | {
        invoiceNumber?: string;
        sacCode?: string;
        paymentStatus?: string;
        charges?: Record<string, number>;
      }
    | undefined;

  const qrTokenPreview = useMemo(() => {
    if (!passData?.qrPayload) return null;
    try {
      const parsed = JSON.parse(passData.qrPayload) as { token?: string };
      return parsed.token ?? null;
    } catch {
      return null;
    }
  }, [passData?.qrPayload]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        detailQuery.refetch(),
        invoiceQuery.refetch(),
        ...(canShowPass ? [passQuery.refetch()] : []),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleExtend = (hours: number) => {
    if (!booking) return;
    const newEnd = new Date(new Date(booking.endTime).getTime() + hours * 60 * 60 * 1000).toISOString();
    Alert.alert(`Extend by ${hours} hr${hours > 1 ? 's' : ''}?`, `New end time: ${formatDateTime(newEnd)}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Extend',
        onPress: () =>
          extendMutation.mutate(
            { id: booking.id, newEndTime: newEnd },
            {
              onSuccess: (res) => {
                const extra = res.data.breakdown?.extraAmount ?? 0;
                Alert.alert('Extended!', `Added ${hours} hr(s). Additional total: ${formatINR(extra)}.`);
                invoiceQuery.refetch();
              },
              onError: (err) => Alert.alert('Cannot Extend', getErrorMessage(err)),
            }
          ),
      },
    ]);
  };

  const handleVerifyQr = () => {
    if (!passData?.qrPayload) return;
    verifyQrMutation.mutate(passData.qrPayload, {
      onSuccess: (res) =>
        Alert.alert('Pass Verified ✓', `Booking ${res.data.bookingCode} is valid (${res.data.status}).`),
      onError: (err) => Alert.alert('Verification Failed', getErrorMessage(err)),
    });
  };

  const handleLogEv = () => {
    if (!booking) return;
    const num = Number(kwh);
    if (!Number.isFinite(num) || num <= 0) {
      Alert.alert('Invalid Reading', 'Enter a positive kWh value.');
      return;
    }
    evMutation.mutate(
      { id: booking.id, payload: { kwhConsumed: num, meterRef: meterRef.trim() || undefined } },
      {
        onSuccess: () => {
          setKwh('');
          setMeterRef('');
          setActiveTool('NONE');
          Alert.alert('EV Session Logged', `${num} kWh added to booking charges.`);
        },
        onError: (err) => Alert.alert('EV Log Failed', getErrorMessage(err)),
      }
    );
  };

  const handleSubmitReview = () => {
    if (!booking) return;
    reviewMutation.mutate(
      { id: booking.id, payload: { rating, comment: reviewComment.trim() || undefined } },
      {
        onSuccess: () => {
          setReviewComment('');
          Alert.alert('Review Submitted', 'Thank you for rating your ParkShare experience!');
        },
        onError: (err) => Alert.alert('Could Not Submit Review', getErrorMessage(err)),
      }
    );
  };

  const handleSubmitDispute = () => {
    if (!booking) return;
    if (disputeDesc.trim().length < 5) {
      Alert.alert('More Detail Needed', 'Please describe the issue (at least 5 characters).');
      return;
    }
    disputeMutation.mutate(
      { id: booking.id, payload: { reason: disputeReason, description: disputeDesc.trim() } },
      {
        onSuccess: () => {
          setDisputeDesc('');
          setActiveTool('NONE');
          Alert.alert('Dispute Opened', 'Our support team will review your case shortly.');
        },
        onError: (err) => Alert.alert('Could Not Open Dispute', getErrorMessage(err)),
      }
    );
  };

  const handleSubmitClaim = () => {
    if (!booking) return;
    if (claimDesc.trim().length < 10) {
      Alert.alert('More Detail Needed', 'Please describe the incident (at least 10 characters).');
      return;
    }
    const amt = Number(claimAmount || 0);
    claimMutation.mutate(
      {
        id: booking.id,
        payload: {
          incidentType,
          description: claimDesc.trim(),
          claimAmount: Number.isFinite(amt) && amt >= 0 ? amt : 0,
        },
      },
      {
        onSuccess: () => {
          setClaimDesc('');
          setClaimAmount('');
          setActiveTool('NONE');
          Alert.alert('Claim Submitted', 'Your insurance claim has been sent to the admin team.');
        },
        onError: (err) => Alert.alert('Claim Failed', getErrorMessage(err)),
      }
    );
  };

  const handleCancel = () => {
    if (!booking) return;
    Alert.alert(`Cancel ${booking.bookingCode}?`, 'Refund follows the cancellation policy.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Booking',
        style: 'destructive',
        onPress: () =>
          cancelMutation.mutate(
            { id: booking.id, reason: `Cancelled by ${isHost ? 'host' : 'seeker'} from detail view` },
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

  const handleSos = () => {
    if (!booking) return;
    Alert.alert('Emergency SOS', `Send an urgent SOS alert for ${booking.bookingCode}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send SOS',
        style: 'destructive',
        onPress: () =>
          sosMutation.mutate(
            { id: booking.id, payload: { note: 'SOS triggered from booking detail screen' } },
            {
              onSuccess: () => Alert.alert('SOS Sent', 'ParkShare support has been alerted.'),
              onError: (err) => Alert.alert('Error', getErrorMessage(err)),
            }
          ),
      },
    ]);
  };

  if (detailQuery.isLoading) {
    return (
      <LinearGradient colors={Gradients.hero} style={styles.root}>
        <SafeAreaView style={styles.center}>
          <ActivityIndicator size="large" color={Palette.indigo400} />
          <Text style={styles.mutedText}>Loading booking...</Text>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (!booking) {
    return (
      <LinearGradient colors={Gradients.hero} style={styles.root}>
        <SafeAreaView style={styles.center}>
          <Ionicons name="alert-circle-outline" size={36} color={Palette.rose500} />
          <Text style={styles.emptyTitle}>Booking not found</Text>
          <GradientButton title="Back to Bookings" onPress={() => router.back()} />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  const badge = STATUS_BADGE[booking.status] ?? {
    bg: 'rgba(148, 163, 184, 0.18)',
    color: Palette.slate300,
    label: booking.status,
  };
  const isPendingHost = booking.status === BOOKING_STATUS.PENDING_HOST_APPROVAL;
  const isConfirmed = booking.status === BOOKING_STATUS.CONFIRMED;
  const isCheckedIn = booking.status === BOOKING_STATUS.CHECKED_IN;
  const isCheckedOut = booking.status === BOOKING_STATUS.CHECKED_OUT;
  const isCompleted = booking.status === BOOKING_STATUS.COMPLETED;
  const seekerReview = booking.reviews?.find((r) => r.reviewerId === booking.seekerId) ?? null;

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.BOOKINGS))}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
            <Ionicons name="arrow-back" size={20} color={Palette.ink} />
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.headerTitle}>{booking.bookingCode}</Text>
            <Text style={styles.headerSub}>{isHost ? 'Host View' : 'Seeker View'}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusText, { color: badge.color }]}>{badge.label}</Text>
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
          {/* Spot & Schedule Summary */}
          <GradientCard style={styles.card}>
            <Text style={styles.spotTitle}>{booking.spot?.title ?? 'Parking Spot'}</Text>
            {booking.spot?.address ? (
              <Text style={styles.subText}>
                <Ionicons name="location-outline" size={13} color={Palette.emerald400} />{' '}
                {booking.spot.address}
              </Text>
            ) : null}

            <View style={styles.divider} />

            <View style={styles.infoGrid}>
              <View style={styles.infoCol}>
                <Text style={styles.label}>Check-In</Text>
                <Text style={styles.valueText}>{formatDateTime(booking.startTime)}</Text>
              </View>
              <View style={styles.infoCol}>
                <Text style={styles.label}>Check-Out</Text>
                <Text style={styles.valueText}>{formatDateTime(booking.endTime)}</Text>
              </View>
            </View>

            <View style={styles.infoGrid}>
              <View style={styles.infoCol}>
                <Text style={styles.label}>Plan</Text>
                <Text style={styles.valueText}>{booking.bookingType}</Text>
              </View>
              <View style={styles.infoCol}>
                <Text style={styles.label}>{isHost ? 'Host Payout' : 'Total Paid'}</Text>
                <Text style={styles.highlightValue}>
                  {formatINR(isHost ? booking.hostPayout : booking.totalAmount)}
                </Text>
              </View>
            </View>
          </GradientCard>

          {/* Driver & Vehicle Details */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>Driver &amp; Vehicle</Text>
            {booking.seeker ? (
              <View style={styles.rowBetween}>
                <View style={styles.inlineRow}>
                  <Ionicons name="person-circle-outline" size={18} color={Palette.indigo400} />
                  <Text style={styles.valueText}>{booking.seeker.name || 'Driver'}</Text>
                </View>
                <View style={styles.trustChip}>
                  <Ionicons name="shield-checkmark-outline" size={11} color={Palette.emerald400} />
                  <Text style={styles.trustChipText}>{booking.seeker.trustLevel.replace('_', ' ')}</Text>
                </View>
              </View>
            ) : null}
            {booking.vehicle ? (
              <View style={styles.vehicleRow}>
                <View style={styles.vehiclePill}>
                  <Ionicons name="car-sport-outline" size={14} color={Palette.cyan400} />
                  <Text style={styles.vehiclePlate}>{booking.vehicle.plateNo}</Text>
                </View>
                <Text style={styles.subText} numberOfLines={1}>
                  {[booking.vehicle.makeModel, booking.vehicle.type.replace('_', ' '), booking.vehicle.color]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>
            ) : null}
          </GradientCard>

          {/* Digital Check-In Pass — Signature Obsidian Pine Card */}
          {canShowPass && passData ? (
            <GradientCard colors={Gradients.cardRail} style={styles.passCard}>
              <View style={styles.rowBetween}>
                <View style={styles.inlineRow}>
                  <Ionicons name="qr-code-outline" size={18} color={Palette.emerald400} />
                  <Text style={styles.passCardTitle}>Digital Gate Pass</Text>
                </View>
                <Text style={styles.passCode}>OTP {passData.otp}</Text>
              </View>

              <View style={styles.passBody}>
                <View style={styles.otpBox}>
                  <Text style={styles.otpBig}>{passData.otp}</Text>
                  <Text style={styles.otpHint}>Share at gate for check-in</Text>
                </View>
                {qrTokenPreview ? (
                  <Text style={styles.tokenText} numberOfLines={1}>
                    Pass Token: {qrTokenPreview}
                  </Text>
                ) : null}
              </View>

              {isHost ? (
                <GradientButton
                  title="Verify Gate Pass"
                  colors={Gradients.emerald}
                  loading={verifyQrMutation.isPending}
                  onPress={handleVerifyQr}
                  leftIcon={<Ionicons name="shield-checkmark" size={16} color={Palette.white} />}
                />
              ) : null}
            </GradientCard>
          ) : null}

          {/* Action Bar */}
          <View style={styles.actionsWrap}>
            <GradientButton
              title="Open Live Chat"
              colors={Gradients.brand}
              onPress={() =>
                router.push(
                  `${ROUTES.CHAT(booking.id)}?bookingCode=${encodeURIComponent(booking.bookingCode)}` as Href
                )
              }
              leftIcon={<Ionicons name="chatbubble-outline" size={16} color={Palette.white} />}
            />

            {isHost && isPendingHost ? (
              <View style={styles.dualRow}>
                <Pressable
                  onPress={() =>
                    acceptMutation.mutate(booking.id, {
                      onSuccess: () => Alert.alert('Accepted', 'Booking is now confirmed.'),
                      onError: (err) => Alert.alert('Error', getErrorMessage(err)),
                    })
                  }
                  style={[styles.secondaryBtn, styles.emeraldFill]}>
                  <Ionicons name="checkmark" size={16} color={Palette.white} />
                  <Text style={styles.btnWhiteText}>Accept</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    declineMutation.mutate(booking.id, {
                      onError: (err) => Alert.alert('Error', getErrorMessage(err)),
                    })
                  }
                  style={[styles.secondaryBtn, styles.dangerOutline]}>
                  <Text style={styles.dangerText}>Decline</Text>
                </Pressable>
              </View>
            ) : null}

            {isSeeker && isConfirmed ? (
              <View style={styles.dualRow}>
                <Pressable
                  onPress={() =>
                    checkInMutation.mutate(
                      { id: booking.id, payload: { otp: booking.checkInOtp ?? undefined } },
                      {
                        onSuccess: () => Alert.alert('Checked In!', 'Enjoy your parking stay.'),
                        onError: (err) => Alert.alert('Failed', getErrorMessage(err)),
                      }
                    )
                  }
                  style={[styles.secondaryBtn, styles.emeraldFill]}>
                  <Ionicons name="enter-outline" size={16} color={Palette.white} />
                  <Text style={styles.btnWhiteText}>Check In</Text>
                </Pressable>
                <Pressable onPress={handleCancel} style={[styles.secondaryBtn, styles.dangerOutline]}>
                  <Text style={styles.dangerText}>Cancel</Text>
                </Pressable>
              </View>
            ) : null}

            {isSeeker && isCheckedIn ? (
              <View style={styles.dualRow}>
                <Pressable
                  onPress={() =>
                    checkOutMutation.mutate(
                      { id: booking.id, payload: {} },
                      {
                        onSuccess: (res) =>
                          Alert.alert(
                            'Checked Out',
                            res.data.overstayAmount > 0
                              ? `Overstay charge: ${formatINR(res.data.overstayAmount)}.`
                              : 'Awaiting host confirmation (auto-confirms in 30 min).'
                          ),
                        onError: (err) => Alert.alert('Failed', getErrorMessage(err)),
                      }
                    )
                  }
                  style={[styles.secondaryBtn, styles.indigoFill]}>
                  <Ionicons name="exit-outline" size={16} color={Palette.white} />
                  <Text style={styles.btnWhiteText}>Check Out</Text>
                </Pressable>
                <Pressable onPress={handleSos} style={[styles.secondaryBtn, styles.dangerOutline]}>
                  <Ionicons name="warning-outline" size={15} color={Palette.rose500} />
                  <Text style={styles.dangerText}>SOS</Text>
                </Pressable>
              </View>
            ) : null}

            {isHost && isCheckedOut ? (
              <GradientButton
                title="Confirm & Release Payout"
                colors={Gradients.emerald}
                loading={confirmCheckOutMutation.isPending}
                onPress={() =>
                  confirmCheckOutMutation.mutate(booking.id, {
                    onSuccess: () => Alert.alert('Payout Released', 'Credited to your wallet.'),
                    onError: (err) => Alert.alert('Error', getErrorMessage(err)),
                  })
                }
                leftIcon={<Ionicons name="wallet-outline" size={16} color={Palette.white} />}
              />
            ) : null}

            {isSeeker && isPendingHost ? (
              <Pressable onPress={handleCancel} style={[styles.secondaryBtn, styles.dangerOutline]}>
                <Text style={styles.dangerText}>Cancel Request</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Extend Booking */}
          {isSeeker && (isConfirmed || isCheckedIn) ? (
            <GradientCard style={styles.card}>
              <View style={styles.inlineRow}>
                <Ionicons name="time-outline" size={17} color={Palette.indigo400} />
                <Text style={styles.cardTitle}>Extend Your Stay</Text>
              </View>
              <View style={styles.chipRow}>
                {EXTEND_HOURS.map((hrs) => (
                  <Pressable
                    key={hrs}
                    disabled={extendMutation.isPending}
                    onPress={() => handleExtend(hrs)}
                    style={styles.chipBtn}>
                    <Text style={styles.chipBtnText}>+{hrs} hr{hrs > 1 ? 's' : ''}</Text>
                  </Pressable>
                ))}
              </View>
            </GradientCard>
          ) : null}

          {/* GST Invoice Card */}
          <GradientCard style={styles.card}>
            <Pressable
              onPress={() => setShowInvoice((prev) => !prev)}
              style={styles.rowBetween}>
              <View style={styles.inlineRow}>
                <Ionicons name="receipt-outline" size={17} color={Palette.emerald400} />
                <Text style={styles.cardTitle}>Tax Invoice (GST)</Text>
              </View>
              <Ionicons
                name={showInvoice ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={Palette.slate400}
              />
            </Pressable>

            {showInvoice ? (
              invoiceQuery.isLoading ? (
                <ActivityIndicator color={Palette.indigo400} />
              ) : (
                <View style={styles.invoiceBody}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subText}>Invoice #</Text>
                    <Text style={styles.monoSmall}>{invoiceData?.invoiceNumber ?? `INV-${booking.bookingCode}`}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subText}>SAC Code</Text>
                    <Text style={styles.monoSmall}>{invoiceData?.sacCode ?? '996743'}</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.rowBetween}>
                    <Text style={styles.subText}>Base Parking</Text>
                    <Text style={styles.valueText}>{formatINR(booking.baseAmount)}</Text>
                  </View>
                  {booking.overstayAmount > 0 ? (
                    <View style={styles.rowBetween}>
                      <Text style={styles.subText}>Overstay</Text>
                      <Text style={styles.valueText}>{formatINR(booking.overstayAmount)}</Text>
                    </View>
                  ) : null}
                  {booking.evChargeAmount && booking.evChargeAmount > 0 ? (
                    <View style={styles.rowBetween}>
                      <Text style={styles.subText}>EV Charging</Text>
                      <Text style={styles.valueText}>{formatINR(booking.evChargeAmount)}</Text>
                    </View>
                  ) : null}
                  <View style={styles.rowBetween}>
                    <Text style={styles.subText}>Service Fee</Text>
                    <Text style={styles.valueText}>{formatINR(booking.serviceFee)}</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={styles.subText}>GST (CGST + SGST)</Text>
                    <Text style={styles.valueText}>{formatINR(booking.gstAmount)}</Text>
                  </View>
                  {booking.depositAmount > 0 ? (
                    <View style={styles.rowBetween}>
                      <Text style={styles.subText}>Refundable Deposit</Text>
                      <Text style={styles.valueText}>{formatINR(booking.depositAmount)}</Text>
                    </View>
                  ) : null}
                  <View style={styles.divider} />
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Grand Total</Text>
                    <Text style={styles.highlightValue}>{formatINR(booking.totalAmount)}</Text>
                  </View>
                </View>
              )
            ) : null}
          </GradientCard>

          {/* Review Section — Seeker only (spot owner cannot review their own listing) */}
          {isCompleted && isSeeker && !isHost ? (
            <GradientCard style={styles.card}>
              {seekerReview ? (
                <>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>Your Review</Text>
                    <View style={styles.inlineRow}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Ionicons
                          key={star}
                          name={star <= seekerReview.rating ? 'star' : 'star-outline'}
                          size={16}
                          color={star <= seekerReview.rating ? Palette.amber400 : Palette.slate500}
                        />
                      ))}
                    </View>
                  </View>
                  {seekerReview.comment ? (
                    <Text style={styles.subText}>{seekerReview.comment}</Text>
                  ) : null}
                </>
              ) : (
                <>
                  <Text style={styles.cardTitle}>Rate This Parking Spot</Text>
                  <View style={styles.starRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Pressable key={star} onPress={() => setRating(star)}>
                        <Ionicons
                          name={star <= rating ? 'star' : 'star-outline'}
                          size={26}
                          color={star <= rating ? Palette.amber400 : Palette.slate500}
                        />
                      </Pressable>
                    ))}
                  </View>
                  <TextInput
                    value={reviewComment}
                    onChangeText={setReviewComment}
                    placeholder="Share a quick note about the parking spot..."
                    placeholderTextColor={Palette.slate500}
                    style={styles.textArea}
                    multiline
                  />
                  <GradientButton
                    title="Submit Review"
                    colors={Gradients.brand}
                    loading={reviewMutation.isPending}
                    onPress={handleSubmitReview}
                  />
                </>
              )}
            </GradientCard>
          ) : null}

          {/* Extra Tools: EV Charging, Dispute, Insurance Claim */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>Booking Tools</Text>
            <View style={styles.chipRow}>
              {booking.spot?.hasEv && (isCheckedIn || isCheckedOut || isCompleted) ? (
                <Pressable
                  onPress={() => setActiveTool(activeTool === 'EV' ? 'NONE' : 'EV')}
                  style={[styles.chipBtn, activeTool === 'EV' && styles.chipBtnActive]}>
                  <Ionicons name="flash" size={13} color={Palette.cyan400} />
                  <Text style={styles.chipBtnText}>Log EV</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => setActiveTool(activeTool === 'DISPUTE' ? 'NONE' : 'DISPUTE')}
                style={[styles.chipBtn, activeTool === 'DISPUTE' && styles.chipBtnActive]}>
                <Ionicons name="flag-outline" size={13} color={Palette.amber400} />
                <Text style={styles.chipBtnText}>Raise Dispute</Text>
              </Pressable>
              <Pressable
                onPress={() => setActiveTool(activeTool === 'CLAIM' ? 'NONE' : 'CLAIM')}
                style={[styles.chipBtn, activeTool === 'CLAIM' && styles.chipBtnActive]}>
                <Ionicons name="shield-outline" size={13} color={Palette.rose500} />
                <Text style={styles.chipBtnText}>Insurance Claim</Text>
              </Pressable>
            </View>

            {activeTool === 'EV' ? (
              <View style={styles.toolForm}>
                <TextInput
                  value={kwh}
                  onChangeText={setKwh}
                  placeholder="Energy consumed (kWh), e.g. 6.5"
                  placeholderTextColor={Palette.slate500}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
                <TextInput
                  value={meterRef}
                  onChangeText={setMeterRef}
                  placeholder="Meter reference (optional)"
                  placeholderTextColor={Palette.slate500}
                  style={styles.input}
                />
                <GradientButton
                  title="Save EV Session"
                  colors={Gradients.emerald}
                  loading={evMutation.isPending}
                  onPress={handleLogEv}
                />
              </View>
            ) : null}

            {activeTool === 'DISPUTE' ? (
              <View style={styles.toolForm}>
                <View style={styles.wrapRow}>
                  {DISPUTE_REASONS.map((r) => (
                    <Pressable
                      key={r}
                      onPress={() => setDisputeReason(r)}
                      style={[styles.miniPill, disputeReason === r && styles.miniPillActive]}>
                      <Text style={styles.miniPillText}>{r.replace(/_/g, ' ')}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={disputeDesc}
                  onChangeText={setDisputeDesc}
                  placeholder="Describe what happened..."
                  placeholderTextColor={Palette.slate500}
                  style={styles.textArea}
                  multiline
                />
                <GradientButton
                  title="Submit Dispute"
                  colors={Gradients.brand}
                  loading={disputeMutation.isPending}
                  onPress={handleSubmitDispute}
                />
              </View>
            ) : null}

            {activeTool === 'CLAIM' ? (
              <View style={styles.toolForm}>
                <View style={styles.wrapRow}>
                  {INCIDENT_TYPES.map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setIncidentType(t)}
                      style={[styles.miniPill, incidentType === t && styles.miniPillActive]}>
                      <Text style={styles.miniPillText}>{t.replace(/_/g, ' ')}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={claimAmount}
                  onChangeText={setClaimAmount}
                  placeholder="Estimated claim amount (INR)"
                  placeholderTextColor={Palette.slate500}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
                <TextInput
                  value={claimDesc}
                  onChangeText={setClaimDesc}
                  placeholder="Describe the incident in detail (min 10 chars)..."
                  placeholderTextColor={Palette.slate500}
                  style={styles.textArea}
                  multiline
                />
                <GradientButton
                  title="Submit Insurance Claim"
                  colors={Gradients.brand}
                  loading={claimMutation.isPending}
                  onPress={handleSubmitClaim}
                />
              </View>
            ) : null}
          </GradientCard>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: Spacing.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  headerTitle: { color: Palette.ink, fontSize: FontSizes.lg, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  headerSub: { color: Palette.inkMuted, fontSize: FontSizes.xs },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radii.full },
  statusText: { fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  scrollContent: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['2xl'], gap: Spacing.md },
  card: { padding: Spacing.base, gap: 10 },
  passCard: { padding: Spacing.base, gap: 10, borderColor: Palette.railBorder },
  passCardTitle: { color: Palette.white, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  cardTitle: { color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  spotTitle: { color: Palette.ink, fontSize: FontSizes.lg, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  subText: { color: Palette.inkSecondary, fontSize: FontSizes.xs, lineHeight: 17 },
  divider: { height: 1, backgroundColor: Palette.border, marginVertical: 2 },
  infoGrid: { flexDirection: 'row', gap: 12 },
  infoCol: { flex: 1, gap: 2 },
  label: { color: Palette.inkMuted, fontSize: 10, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  valueText: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  highlightValue: { color: Palette.spruce900, fontSize: FontSizes.base, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trustChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
  },
  trustChipText: { color: Palette.spruce700, fontSize: 9, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  vehiclePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceMuted,
  },
  vehiclePlate: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  passCode: { color: Palette.emerald400, fontSize: FontSizes.xs, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  passBody: { alignItems: 'center', gap: 8, paddingVertical: 6 },
  otpBox: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.35)',
  },
  otpBig: { color: Palette.white, fontSize: 32, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold, letterSpacing: 8 },
  otpHint: { color: '#D1D8D4', fontSize: 11, marginTop: 4 },
  tokenText: { color: Palette.railMuted, fontSize: 10, fontFamily: FontFamilies.mono },
  actionsWrap: { gap: 10 },
  dualRow: { flexDirection: 'row', gap: 8 },
  secondaryBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: Radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  emeraldFill: { backgroundColor: Palette.spruce900 },
  indigoFill: { backgroundColor: Palette.teal },
  dangerOutline: {
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: Palette.dangerBorder,
  },
  btnWhiteText: { color: Palette.white, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  dangerText: { color: Palette.red500, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipBtnActive: { backgroundColor: Palette.spruce50, borderColor: Palette.spruce900 },
  chipBtnText: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  invoiceBody: { gap: 7, paddingTop: 4 },
  monoSmall: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  starRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  toolForm: { gap: 10, paddingTop: 6 },
  input: {
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
    color: Palette.ink,
    paddingHorizontal: 12,
    fontSize: FontSizes.xs,
  },
  textArea: {
    minHeight: 72,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
    color: Palette.ink,
    padding: 12,
    fontSize: FontSizes.xs,
    textAlignVertical: 'top',
  },
  miniPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  miniPillActive: { backgroundColor: Palette.spruce900, borderColor: Palette.spruce900 },
  miniPillText: { color: Palette.inkSecondary, fontSize: 10, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  emptyTitle: { color: Palette.ink, fontSize: FontSizes.lg, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  mutedText: { color: Palette.inkMuted, fontSize: FontSizes.sm },
  pressed: { opacity: 0.8 },
});
