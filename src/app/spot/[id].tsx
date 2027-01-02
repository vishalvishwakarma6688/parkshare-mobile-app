import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientButton, GradientCard } from '@/components/common';
import {
  BOOKING_TYPES,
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
  useActiveCoupons,
  useBookingQuote,
  useCreateBooking,
  useCreatePass,
  useMyPoints,
  useSpotDetail,
  useSpotReviews,
  useVehicles,
} from '@/hooks';
import { useAuthStore } from '@/store';
import type { BookingType, Spot } from '@/types';
import { formatINR, getErrorMessage } from '@/utils';

const SCREEN_WIDTH = Dimensions.get('window').width;

const DURATION_OPTIONS: Record<BookingType, Array<{ label: string; hours: number }>> = {
  HOURLY: [
    { label: '2 hrs', hours: 2 },
    { label: '4 hrs', hours: 4 },
    { label: '8 hrs', hours: 8 },
  ],
  DAILY: [
    { label: '1 day', hours: 24 },
    { label: '3 days', hours: 72 },
    { label: '7 days', hours: 168 },
  ],
  MONTHLY: [{ label: '30 days', hours: 24 * 30 }],
};

interface SpotWithExtras extends Spot {
  hostBadges?: Array<{ code: string; label: string }>;
}

interface QuoteBreakdown {
  baseAmount: number;
  serviceFee: number;
  gstAmount: number;
  depositAmount: number;
  discountAmount?: number;
  pointsUsed?: number;
  pointsDiscount?: number;
  totalAmount: number;
}

export default function SpotDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const spotId = params.id ?? '';
  const user = useAuthStore((state) => state.user);

  const [photoIndex, setPhotoIndex] = useState(0);
  const [bookingType, setBookingType] = useState<BookingType>(BOOKING_TYPES.HOURLY);
  const [durationHours, setDurationHours] = useState(2);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [asMonthlyPass, setAsMonthlyPass] = useState(true);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [usePoints, setUsePoints] = useState(false);

  const spotQuery = useSpotDetail(spotId);
  const reviewsQuery = useSpotReviews(spotId);
  const vehiclesQuery = useVehicles();
  const activeCouponsQuery = useActiveCoupons();
  const pointsQuery = useMyPoints();
  const quoteMutation = useBookingQuote();
  const createBookingMutation = useCreateBooking();
  const createPassMutation = useCreatePass();
  const activeCoupons = activeCouponsQuery.data?.data ?? [];
  const pointsData = pointsQuery.data?.data;

  const spot = spotQuery.data?.data as SpotWithExtras | undefined;
  const reviews = (reviewsQuery.data?.data ?? []) as Array<{
    id: string;
    rating: number;
    comment?: string | null;
    reviewer?: { name?: string | null };
  }>;
  const vehicles = vehiclesQuery.data?.data ?? [];

  useEffect(() => {
    if (!selectedVehicleId && vehicles.length > 0) {
      setSelectedVehicleId(vehicles[0].id);
    }
  }, [vehicles, selectedVehicleId]);

  const timeWindow = useMemo(() => {
    // Start 1 hour from now (rounded to clean minute)
    const start = new Date(Date.now() + 60 * 60 * 1000);
    start.setSeconds(0, 0);
    const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
    return {
      startTime: start.toISOString(),
      endTime: end.toISOString(),
    };
  }, [durationHours]);

  // Fetch live backend quote whenever spot, booking type, duration, coupon, or points changes
  useEffect(() => {
    if (!spot?.id || spot.status !== 'ACTIVE') return;
    quoteMutation.mutate(
      {
        spotId: spot.id,
        bookingType,
        startTime: timeWindow.startTime,
        endTime: timeWindow.endTime,
        ...(appliedCouponCode ? { couponCode: appliedCouponCode } : {}),
        usePoints,
      },
      {
        onSuccess: (res) => {
          const applied = (res.data as { appliedCoupon?: { code: string; discountAmount: number } | null })?.appliedCoupon;
          if (applied) {
            setCouponError(null);
            setCouponMessage(`Applied ${applied.code}: saved ${formatINR(applied.discountAmount)}`);
          } else {
            setCouponMessage(null);
          }
        },
        onError: (err) => {
          if (appliedCouponCode) {
            setCouponMessage(null);
            setCouponError(getErrorMessage(err));
            setAppliedCouponCode(null);
          }
        },
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot?.id, spot?.status, bookingType, timeWindow.startTime, timeWindow.endTime, appliedCouponCode, usePoints]);

  const handleSelectType = (type: BookingType) => {
    setBookingType(type);
    setDurationHours(DURATION_OPTIONS[type][0].hours);
  };

  const handleBookNow = () => {
    if (!spot) return;
    if (spot.hostId === user?.id) {
      Alert.alert('Own Listing', 'You cannot book your own parking spot.');
      return;
    }
    if (!selectedVehicleId) {
      Alert.alert(
        'Add a Vehicle First',
        'Please register your vehicle before booking a parking spot.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Add Vehicle', onPress: () => router.push(ROUTES.KYC_VEHICLES as Href) },
        ]
      );
      return;
    }

    if (bookingType === BOOKING_TYPES.MONTHLY && asMonthlyPass) {
      createPassMutation.mutate(
        {
          spotId: spot.id,
          vehicleId: selectedVehicleId,
          autoRenew: true,
        },
        {
          onSuccess: (res) => {
            const passCode = res.data?.pass?.passCode;
            Alert.alert(
              'Monthly Pass Activated! 🎉',
              `Recurring pass ${passCode ?? ''} is now active with auto-renew enabled.`,
              [
                {
                  text: 'Manage Passes',
                  onPress: () => router.replace(ROUTES.PASSES_ALERTS as Href),
                },
              ]
            );
          },
          onError: (err) => Alert.alert('Could Not Start Pass', getErrorMessage(err)),
        }
      );
      return;
    }

    createBookingMutation.mutate(
      {
        spotId: spot.id,
        vehicleId: selectedVehicleId,
        bookingType,
        startTime: timeWindow.startTime,
        endTime: timeWindow.endTime,
        ...(appliedCouponCode ? { couponCode: appliedCouponCode } : {}),
        usePoints,
      },
      {
        onSuccess: (res) => {
          Alert.alert(
            spot.instantBook ? 'Booking Confirmed! 🎉' : 'Request Sent!',
            `Booking ${res.data.bookingCode} created for ${formatINR(res.data.totalAmount)}.${
              res.data.checkInOtp ? `\nCheck-in OTP: ${res.data.checkInOtp}` : ''
            }`,
            [{ text: 'View Bookings', onPress: () => router.replace(ROUTES.BOOKINGS as Href) }]
          );
        },
      }
    );
  };

  const quoteData = quoteMutation.data?.data as
    | { availableBySchedule?: boolean; breakdown?: QuoteBreakdown }
    | undefined;
  const breakdown = quoteData?.breakdown;

  const isOwnSpot = Boolean(spot && user && spot.hostId === user.id);

  if (spotQuery.isLoading) {
    return (
      <LinearGradient colors={Gradients.hero} style={styles.center}>
        <ActivityIndicator size="large" color={Palette.indigo400} />
        <Text style={styles.loadingText}>Loading parking spot...</Text>
      </LinearGradient>
    );
  }

  if (!spot) {
    return (
      <LinearGradient colors={Gradients.hero} style={styles.center}>
        <Ionicons name="alert-circle-outline" size={40} color={Palette.rose500} />
        <Text style={styles.errorTitle}>Parking spot not found</Text>
        <GradientButton title="Go Back" onPress={() => router.back()} />
      </LinearGradient>
    );
  }

  const photos = spot.photos?.length ? spot.photos : [];
  const bookingError = createBookingMutation.isError
    ? getErrorMessage(createBookingMutation.error)
    : quoteMutation.isError
      ? getErrorMessage(quoteMutation.error)
      : null;

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {/* Photo Carousel */}
        <View style={styles.galleryWrap}>
          {photos.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                setPhotoIndex(idx);
              }}>
              {photos.map((url, idx) => (
                <Image
                  key={`${url}-${idx}`}
                  source={{ uri: url }}
                  style={styles.heroPhoto}
                  contentFit="cover"
                />
              ))}
            </ScrollView>
          ) : (
            <LinearGradient colors={Gradients.brand} style={styles.heroPhotoPlaceholder}>
              <Ionicons name="car-sport" size={48} color={Palette.white} />
            </LinearGradient>
          )}

          {/* Top Floating Controls */}
          <SafeAreaView edges={['top']} style={styles.floatingHeader}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.HOME))}
              style={styles.floatingBtn}>
              <Ionicons name="arrow-back" size={20} color={Palette.white} />
            </Pressable>

            {photos.length > 0 ? (
              <View style={styles.photoCounter}>
                <Text style={styles.photoCounterText}>
                  {photoIndex + 1} / {photos.length}
                </Text>
              </View>
            ) : null}
          </SafeAreaView>

          {spot.instantBook ? (
            <View style={styles.instantPill}>
              <Ionicons name="flash" size={12} color={Palette.white} />
              <Text style={styles.instantPillText}>Instant Book</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          {/* Title & Location */}
          <View style={styles.titleBlock}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>{spot.title}</Text>
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={13} color={Palette.amber400} />
                <Text style={styles.ratingText}>
                  {spot.ratingCount > 0 ? spot.ratingAvg.toFixed(1) : 'New'}
                </Text>
              </View>
            </View>

            <Text style={styles.address}>
              <Ionicons name="location" size={14} color={Palette.emerald400} />{' '}
              {spot.societyName ? `${spot.societyName}, ` : ''}
              {spot.address}, {spot.city}
            </Text>

            <View style={styles.chipRow}>
              <View style={styles.infoChip}>
                <Ionicons name="layers-outline" size={13} color={Palette.indigo400} />
                <Text style={styles.infoChipText}>{spot.type}</Text>
              </View>
              <View style={styles.infoChip}>
                <Ionicons name="car-outline" size={13} color={Palette.slate300} />
                <Text style={styles.infoChipText}>{spot.vehicleSize.replace('_', ' ')}</Text>
              </View>
              {spot.hasEv ? (
                <View style={[styles.infoChip, styles.evChip]}>
                  <Ionicons name="flash" size={13} color={Palette.cyan400} />
                  <Text style={[styles.infoChipText, { color: Palette.cyan400 }]}>EV Charger</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Description */}
          {spot.description ? (
            <GradientCard style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>About This Spot</Text>
              <Text style={styles.bodyText}>{spot.description}</Text>
            </GradientCard>
          ) : null}

          {/* Host Card */}
          <GradientCard style={styles.sectionCard}>
            <View style={styles.hostRow}>
              <LinearGradient colors={Gradients.brand} style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(spot.host?.name?.[0] ?? 'H').toUpperCase()}
                </Text>
              </LinearGradient>
              <View style={styles.flex}>
                <Text style={styles.hostName}>{spot.host?.name ?? 'Verified Host'}</Text>
                <Text style={styles.hostMeta}>
                  Trust Level: {spot.host?.trustLevel ?? 'BASIC'}
                </Text>
              </View>
              <Ionicons name="shield-checkmark" size={22} color={Palette.spruce700} />
            </View>

            {spot.hostBadges && spot.hostBadges.length > 0 ? (
              <View style={styles.chipRow}>
                {spot.hostBadges.map((b) => (
                  <View key={b.code} style={styles.badgeChip}>
                    <Ionicons name="ribbon-outline" size={12} color={Palette.amber500} />
                    <Text style={styles.badgeChipText}>{b.label}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </GradientCard>

          {/* Rules */}
          {spot.rules && spot.rules.length > 0 ? (
            <GradientCard style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Parking Rules</Text>
              {spot.rules.map((rule) => (
                <View key={rule} style={styles.ruleRow}>
                  <Ionicons name="checkmark-circle-outline" size={16} color={Palette.spruce700} />
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
            </GradientCard>
          ) : null}

          {/* Booking Quote & Vehicle Card */}
          {!isOwnSpot && spot.status === 'ACTIVE' ? (
            <GradientCard style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Choose Booking Plan</Text>

              <View style={styles.typeTabs}>
                {([BOOKING_TYPES.HOURLY, BOOKING_TYPES.DAILY, BOOKING_TYPES.MONTHLY] as BookingType[]).map(
                  (type) => {
                    const price =
                      type === 'HOURLY'
                        ? spot.pricing?.hourly
                        : type === 'DAILY'
                          ? spot.pricing?.daily
                          : spot.pricing?.monthly;
                    if (!price) return null;
                    const active = bookingType === type;
                    return (
                      <Pressable
                        key={type}
                        onPress={() => handleSelectType(type)}
                        style={[styles.typeTab, active && styles.typeTabActive]}>
                        <Text style={[styles.typeTabLabel, active && styles.typeTabLabelActive]}>
                          {type}
                        </Text>
                        <Text style={[styles.typeTabPrice, active && { color: Palette.white }]}>
                          {formatINR(price)}
                        </Text>
                      </Pressable>
                    );
                  }
                )}
              </View>

              <Text style={styles.subLabel}>Duration (starts in 1 hr)</Text>
              <View style={styles.chipRow}>
                {DURATION_OPTIONS[bookingType].map((opt) => {
                  const active = durationHours === opt.hours;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setDurationHours(opt.hours)}
                      style={[styles.durChip, active && styles.durChipActive]}>
                      <Text style={[styles.durChipText, active && { color: Palette.white }]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {bookingType === BOOKING_TYPES.MONTHLY ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 12,
                    borderRadius: Radii.md,
                    borderWidth: 1,
                    borderColor: Palette.spruceBorder,
                    backgroundColor: Palette.spruce50,
                  }}>
                  <View style={styles.flex}>
                    <Text style={{ color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold}}>
                      Recurring Monthly Pass
                    </Text>
                    <Text style={{ color: Palette.inkSecondary, fontSize: 11, marginTop: 2 }}>
                      Auto-renews every 30 days. Cancel anytime in Passes.
                    </Text>
                  </View>
                  <Switch
                    value={asMonthlyPass}
                    onValueChange={setAsMonthlyPass}
                    trackColor={{ false: Palette.borderStrong, true: Palette.spruce900 }}
                    thumbColor={Palette.white}
                  />
                </View>
              ) : null}

              <Text style={styles.subLabel}>Select Vehicle</Text>
              {vehicles.length === 0 ? (
                <Text style={styles.warnText}>
                  No vehicles added yet. Register one in your profile before booking.
                </Text>
              ) : (
                <View style={styles.chipRow}>
                  {vehicles.map((v) => {
                    const active = selectedVehicleId === v.id;
                    return (
                      <Pressable
                        key={v.id}
                        onPress={() => setSelectedVehicleId(v.id)}
                        style={[styles.durChip, active && styles.durChipActive]}>
                        <Ionicons
                          name="car-outline"
                          size={14}
                          color={active ? Palette.white : Palette.inkSecondary}
                        />
                        <Text style={[styles.durChipText, active && { color: Palette.white }]}>
                          {v.plateNo}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {/* Promo Coupon Section */}
              <View style={styles.couponBox}>
                <View style={styles.couponInputRow}>
                  <Ionicons name="pricetag-outline" size={16} color={Palette.spruce700} />
                  <TextInput
                    value={couponInput}
                    onChangeText={(t) => {
                      setCouponInput(t.toUpperCase());
                      if (couponError) setCouponError(null);
                    }}
                    placeholder="Enter promo code"
                    placeholderTextColor={Palette.inkMuted}
                    autoCapitalize="characters"
                    style={styles.couponInput}
                  />
                  {appliedCouponCode ? (
                    <Pressable
                      onPress={() => {
                        setAppliedCouponCode(null);
                        setCouponInput('');
                        setCouponMessage(null);
                        setCouponError(null);
                      }}
                      style={styles.couponRemoveBtn}>
                      <Text style={styles.couponRemoveText}>Remove</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => {
                        const code = couponInput.trim().toUpperCase();
                        if (!code) return;
                        setCouponMessage(null);
                        setCouponError(null);
                        setAppliedCouponCode(code);
                      }}
                      style={styles.couponApplyBtn}>
                      <Text style={styles.couponApplyText}>Apply</Text>
                    </Pressable>
                  )}
                </View>

                {couponMessage ? (
                  <Text style={[styles.couponMsg, { color: Palette.spruce700 }]}>
                    {couponMessage}
                  </Text>
                ) : couponError ? (
                  <Text style={[styles.couponMsg, { color: Palette.red500 }]}>
                    {couponError}
                  </Text>
                ) : null}

                {activeCoupons.length > 0 && !appliedCouponCode ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}>
                    {activeCoupons.map((c) => (
                      <Pressable
                        key={c.id}
                        onPress={() => {
                          setCouponInput(c.code);
                          setCouponMessage(null);
                          setCouponError(null);
                          setAppliedCouponCode(c.code);
                        }}
                        style={styles.offerChip}>
                        <Text style={styles.offerChipCode}>{c.code}</Text>
                        <Text style={styles.offerChipLabel}>
                          {c.discountType === 'PERCENT'
                            ? `${c.discountValue}% off`
                            : `${formatINR(c.discountValue)} off`}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : null}
              </View>

              {/* ParkCoins Redemption Toggle */}
              {pointsData && pointsData.balance > 0 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    padding: 10,
                    borderRadius: Radii.md,
                    borderWidth: 1,
                    borderColor: Palette.amberBorder,
                    backgroundColor: Palette.amberSoft,
                  }}>
                  <Ionicons name="sparkles" size={16} color={Palette.amber500} />
                  <View style={styles.flex}>
                    <Text style={{ color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold}}>
                      Use ParkCoins ({pointsData.balance} available)
                    </Text>
                    <Text style={{ color: Palette.inkSecondary, fontSize: 10.5 }}>
                      Worth up to {formatINR(pointsData.inrValue)} (max {pointsData.config.maxRedeemPercent}% off base)
                    </Text>
                  </View>
                  <Switch
                    value={usePoints}
                    onValueChange={setUsePoints}
                    trackColor={{ false: Palette.borderStrong, true: Palette.amber500 }}
                    thumbColor={Palette.white}
                  />
                </View>
              ) : null}

              {/* Live Price Breakup */}
              {quoteMutation.isPending ? (
                <ActivityIndicator color={Palette.indigo400} style={{ marginVertical: 8 }} />
              ) : breakdown ? (
                <View style={styles.breakdownBox}>
                  <View style={styles.breakRow}>
                    <Text style={styles.breakLabel}>Parking Base</Text>
                    <Text style={styles.breakVal}>{formatINR(breakdown.baseAmount)}</Text>
                  </View>
                  <View style={styles.breakRow}>
                    <Text style={styles.breakLabel}>Service Fee</Text>
                    <Text style={styles.breakVal}>{formatINR(breakdown.serviceFee)}</Text>
                  </View>
                  <View style={styles.breakRow}>
                    <Text style={styles.breakLabel}>GST</Text>
                    <Text style={styles.breakVal}>{formatINR(breakdown.gstAmount)}</Text>
                  </View>
                  {breakdown.depositAmount > 0 ? (
                    <View style={styles.breakRow}>
                      <Text style={styles.breakLabel}>Refundable Deposit</Text>
                      <Text style={styles.breakVal}>{formatINR(breakdown.depositAmount)}</Text>
                    </View>
                  ) : null}
                  {breakdown.discountAmount && breakdown.discountAmount > 0 ? (
                    <View style={styles.breakRow}>
                      <Text style={[styles.breakLabel, { color: Palette.emerald400 }]}>
                        Promo Discount{appliedCouponCode ? ` (${appliedCouponCode})` : ''}
                      </Text>
                      <Text style={[styles.breakVal, { color: Palette.emerald400 }]}>
                        -{formatINR(breakdown.discountAmount)}
                      </Text>
                    </View>
                  ) : null}
                  {breakdown.pointsDiscount && breakdown.pointsDiscount > 0 ? (
                    <View style={styles.breakRow}>
                      <Text style={[styles.breakLabel, { color: Palette.amber400 }]}>
                        ParkCoins ({breakdown.pointsUsed ?? 0} pts)
                      </Text>
                      <Text style={[styles.breakVal, { color: Palette.amber400 }]}>
                        -{formatINR(breakdown.pointsDiscount)}
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.breakDivider} />
                  <View style={styles.breakRow}>
                    <Text style={styles.totalLabel}>Total Payable</Text>
                    <Text style={styles.totalVal}>{formatINR(breakdown.totalAmount)}</Text>
                  </View>
                </View>
              ) : null}

              {bookingError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color={Palette.rose500} />
                  <Text style={styles.errorBannerText}>{bookingError}</Text>
                </View>
              ) : null}
            </GradientCard>
          ) : null}

          {/* Reviews */}
          <GradientCard style={styles.sectionCard}>
            <View style={styles.titleRow}>
              <Text style={styles.sectionTitle}>Reviews</Text>
              <Text style={styles.hostMeta}>{reviews.length} total</Text>
            </View>
            {reviews.length === 0 ? (
              <Text style={styles.bodyText}>No reviews yet for this spot.</Text>
            ) : (
              reviews.map((rev) => (
                <View key={rev.id} style={styles.reviewItem}>
                  <View style={styles.titleRow}>
                    <Text style={styles.reviewerName}>{rev.reviewer?.name ?? 'Driver'}</Text>
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={12} color={Palette.amber400} />
                      <Text style={styles.ratingText}>{rev.rating}</Text>
                    </View>
                  </View>
                  {rev.comment ? <Text style={styles.reviewComment}>{rev.comment}</Text> : null}
                </View>
              ))
            )}
          </GradientCard>
        </View>
      </ScrollView>

      {/* Sticky Bottom CTA */}
      {!isOwnSpot && spot.status === 'ACTIVE' ? (
        <SafeAreaView edges={['bottom']} style={styles.bottomBar}>
          <View>
            <Text style={styles.bottomPrice}>
              {formatINR(breakdown?.totalAmount ?? spot.pricing?.hourly ?? 0)}
            </Text>
            <Text style={styles.bottomPriceSub}>Total incl. fees</Text>
          </View>
          <GradientButton
            title={
              bookingType === BOOKING_TYPES.MONTHLY && asMonthlyPass
                ? 'Start Monthly Pass'
                : spot.instantBook
                  ? 'Book Now'
                  : 'Request to Book'
            }
            colors={Gradients.emerald}
            loading={createBookingMutation.isPending || createPassMutation.isPending}
            onPress={handleBookNow}
            style={styles.bookBtn}
          />
        </SafeAreaView>
      ) : null}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: Spacing.xl,
  },
  loadingText: { color: Palette.inkSecondary, fontSize: FontSizes.sm },
  errorTitle: { color: Palette.ink, fontSize: FontSizes.lg, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  scrollContent: { paddingBottom: 110 },
  galleryWrap: { width: SCREEN_WIDTH, height: 260, position: 'relative' },
  heroPhoto: { width: SCREEN_WIDTH, height: 260 },
  heroPhotoPlaceholder: {
    width: SCREEN_WIDTH,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.sm,
  },
  floatingBtn: {
    width: 40,
    height: 40,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(9, 13, 22, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCounter: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(9, 13, 22, 0.72)',
  },
  photoCounterText: { color: Palette.white, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  instantPill: {
    position: 'absolute',
    bottom: 12,
    left: Spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.full,
    backgroundColor: Palette.emerald600,
  },
  instantPillText: { color: Palette.white, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  body: { paddingHorizontal: Spacing.base, paddingTop: Spacing.base, gap: Spacing.md },
  titleBlock: { gap: 8 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  title: {
    flex: 1,
    color: Palette.ink,
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Palette.amberSoft,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { color: Palette.amber500, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  address: { color: Palette.inkSecondary, fontSize: FontSizes.sm, lineHeight: 20 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceMuted,
  },
  evChip: { backgroundColor: Palette.spruce50, borderWidth: 1, borderColor: Palette.spruceBorder },
  infoChipText: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  sectionCard: { gap: 10, padding: Spacing.base },
  sectionTitle: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  bodyText: { color: Palette.inkSecondary, fontSize: FontSizes.sm, lineHeight: 20 },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Palette.white, fontSize: FontSizes.lg, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  hostName: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  hostMeta: { color: Palette.inkMuted, fontSize: FontSizes.xs },
  badgeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Palette.amberSoft,
  },
  badgeChipText: { color: Palette.amber500, fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruleText: { color: Palette.inkSecondary, fontSize: FontSizes.sm },
  typeTabs: { flexDirection: 'row', gap: 8 },
  typeTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
    alignItems: 'center',
    gap: 2,
  },
  typeTabActive: { borderColor: Palette.spruce900, backgroundColor: Palette.spruce900 },
  typeTabLabel: { color: Palette.inkMuted, fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  typeTabLabelActive: { color: '#DCFCE7' },
  typeTabPrice: { color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  subLabel: { color: Palette.inkSecondary, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold, marginTop: 4 },
  durChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
  },
  durChipActive: { borderColor: Palette.spruce900, backgroundColor: Palette.spruce900 },
  durChipText: { color: Palette.inkSecondary, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  warnText: { color: Palette.amber500, fontSize: FontSizes.xs },
  breakdownBox: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: 6,
    borderWidth: 1,
    borderColor: Palette.border,
    marginTop: 4,
  },
  breakRow: { flexDirection: 'row', justifyContent: 'space-between' },
  breakLabel: { color: Palette.inkSecondary, fontSize: FontSizes.xs },
  breakVal: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  breakDivider: { height: 1, backgroundColor: Palette.border, marginVertical: 4 },
  totalLabel: { color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  totalVal: { color: Palette.spruce900, fontSize: FontSizes.base, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: Palette.dangerBorder,
    borderRadius: Radii.md,
    padding: 10,
  },
  errorBannerText: { flex: 1, color: Palette.red500, fontSize: FontSizes.xs },
  reviewItem: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 10,
    gap: 4,
  },
  reviewerName: { color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  reviewComment: { color: Palette.inkSecondary, fontSize: FontSizes.xs, lineHeight: 18 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: Spacing.base,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  bottomPrice: { color: Palette.ink, fontSize: FontSizes.xl, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  bottomPriceSub: { color: Palette.inkMuted, fontSize: 10 },
  bookBtn: { flex: 1 },
  couponBox: { gap: 8, marginTop: 4 },
  couponInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    paddingLeft: 12,
    paddingRight: 6,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
  },
  couponInput: {
    flex: 1,
    color: Palette.ink,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold,
    letterSpacing: 0.6,
  },
  couponApplyBtn: {
    paddingHorizontal: 14,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Palette.spruce900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponApplyText: { color: Palette.white, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  couponRemoveBtn: {
    paddingHorizontal: 12,
    height: 32,
    borderRadius: Radii.sm,
    backgroundColor: Palette.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  couponRemoveText: { color: Palette.red500, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  couponMsg: { fontSize: 11, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  offerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
    backgroundColor: Palette.spruce50,
  },
  offerChipCode: { color: Palette.spruce900, fontSize: 10.5, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  offerChipLabel: { color: Palette.inkSecondary, fontSize: 10.5 },
});
