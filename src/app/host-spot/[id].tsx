import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
  useAddBlackout,
  useSetSpotAvailability,
  useSpotCalendar,
  useSpotDetail,
  useUpdateSpot,
} from '@/hooks';
import { formatDateTime, formatINR, getErrorMessage } from '@/utils';

const DAYS = [
  { day: 0, label: 'Sun' },
  { day: 1, label: 'Mon' },
  { day: 2, label: 'Tue' },
  { day: 3, label: 'Wed' },
  { day: 4, label: 'Thu' },
  { day: 5, label: 'Fri' },
  { day: 6, label: 'Sat' },
] as const;

export default function HostSpotManageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const spotId = id ?? '';

  const detailQuery = useSpotDetail(spotId);
  const calendarQuery = useSpotCalendar(spotId);
  const updateSpot = useUpdateSpot();
  const setAvailability = useSetSpotAvailability();
  const addBlackout = useAddBlackout();

  const spot = detailQuery.data?.data;
  const calendar = calendarQuery.data?.data as
    | {
        availability?: Array<{ dayOfWeek: number; startTime: string; endTime: string; isActive: boolean }>;
        blackouts?: Array<{ id: string; startDatetime: string; endDatetime: string; reason?: string | null }>;
        bookings?: Array<{ id: string; bookingCode: string; status: string; startTime: string; endTime: string }>;
      }
    | undefined;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [hourly, setHourly] = useState('');
  const [daily, setDaily] = useState('');
  const [monthly, setMonthly] = useState('');
  const [deposit, setDeposit] = useState('0');
  const [instantBook, setInstantBook] = useState(false);
  const [hasEv, setHasEv] = useState(false);

  const [activeDays, setActiveDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [startTime, setStartTime] = useState('06:00');
  const [endTime, setEndTime] = useState('23:00');
  const [blackoutHours, setBlackoutHours] = useState('24');
  const [blackoutReason, setBlackoutReason] = useState('');

  useEffect(() => {
    if (!spot) return;
    setTitle(spot.title);
    setDescription(spot.description ?? '');
    setHourly(spot.pricing?.hourly ? String(spot.pricing.hourly) : '');
    setDaily(spot.pricing?.daily ? String(spot.pricing.daily) : '');
    setMonthly(spot.pricing?.monthly ? String(spot.pricing.monthly) : '');
    setDeposit(String(spot.pricing?.deposit ?? 0));
    setInstantBook(Boolean(spot.instantBook));
    setHasEv(Boolean(spot.hasEv));
  }, [spot]);

  useEffect(() => {
    const slots = calendar?.availability;
    if (!slots || slots.length === 0) return;
    setActiveDays(slots.filter((s) => s.isActive).map((s) => s.dayOfWeek));
    setStartTime(slots[0].startTime);
    setEndTime(slots[0].endTime);
  }, [calendar?.availability]);

  const handleSaveDetails = () => {
    if (!spot) return;
    if (title.trim().length < 5) {
      Alert.alert('Validation', 'Title must be at least 5 characters.');
      return;
    }

    updateSpot.mutate(
      {
        id: spot.id,
        payload: {
          title: title.trim(),
          description: description.trim() || undefined,
          instantBook,
          hasEv,
          pricing: {
            hourly: hourly ? Number(hourly) : null,
            daily: daily ? Number(daily) : null,
            monthly: monthly ? Number(monthly) : null,
            deposit: Number(deposit || 0),
          },
        },
      },
      {
        onSuccess: () => Alert.alert('Saved', 'Spot details & pricing updated.'),
        onError: (err) => Alert.alert('Save Failed', getErrorMessage(err)),
      }
    );
  };

  const handleStatusChange = (next: 'PAUSED' | 'ACTIVE' | 'PENDING_APPROVAL') => {
    if (!spot) return;
    updateSpot.mutate(
      { id: spot.id, payload: { status: next } },
      {
        onSuccess: () => Alert.alert('Status Updated', `Listing is now ${next.replace('_', ' ')}.`),
        onError: (err) => Alert.alert('Update Failed', getErrorMessage(err)),
      }
    );
  };

  const toggleDay = (day: number) => {
    setActiveDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const handleSaveSchedule = () => {
    if (!spot) return;
    if (activeDays.length === 0) {
      Alert.alert('Pick Days', 'Select at least one active day.');
      return;
    }
    const timeRegex = /^\d{2}:\d{2}$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      Alert.alert('Invalid Time', 'Use HH:MM format (e.g. 06:00 and 23:00).');
      return;
    }

    const slots = activeDays.sort().map((dayOfWeek) => ({
      dayOfWeek,
      startTime,
      endTime,
      isActive: true,
    }));

    setAvailability.mutate(
      { id: spot.id, slots },
      {
        onSuccess: () => Alert.alert('Availability Saved', 'Weekly schedule updated.'),
        onError: (err) => Alert.alert('Failed', getErrorMessage(err)),
      }
    );
  };

  const handleAddBlackout = () => {
    if (!spot) return;
    const hrs = Number(blackoutHours);
    if (!Number.isFinite(hrs) || hrs <= 0) {
      Alert.alert('Invalid Duration', 'Enter a positive number of hours.');
      return;
    }
    const start = new Date();
    const end = new Date(start.getTime() + hrs * 60 * 60 * 1000);
    addBlackout.mutate(
      {
        id: spot.id,
        payload: {
          startDatetime: start.toISOString(),
          endDatetime: end.toISOString(),
          reason: blackoutReason.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          setBlackoutReason('');
          Alert.alert('Blocked Out', `Spot blocked for the next ${hrs} hours.`);
        },
        onError: (err) => Alert.alert('Failed', getErrorMessage(err)),
      }
    );
  };

  if (detailQuery.isLoading) {
    return (
      <LinearGradient colors={Gradients.hero} style={styles.root}>
        <SafeAreaView style={styles.center}>
          <ActivityIndicator size="large" color={Palette.emerald400} />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  if (!spot) {
    return (
      <LinearGradient colors={Gradients.hero} style={styles.root}>
        <SafeAreaView style={styles.center}>
          <Text style={styles.titleText}>Spot not found</Text>
          <GradientButton title="Back" onPress={() => router.back()} />
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={Palette.ink} />
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Manage Listing
            </Text>
            <Text style={styles.headerSub}>{spot.status.replace('_', ' ')}</Text>
          </View>
          <Pressable
            onPress={() => router.push(ROUTES.SPOT_DETAIL(spot.id) as Href)}
            style={styles.previewBtn}>
            <Ionicons name="eye-outline" size={16} color={Palette.spruce900} />
            <Text style={styles.previewText}>Preview</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Quick Status Control */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>Listing Visibility</Text>
            <View style={styles.rowGap}>
              {spot.status === 'ACTIVE' ? (
                <GradientButton
                  title="Pause Listing"
                  colors={['#B45309', '#92400E']}
                  loading={updateSpot.isPending}
                  onPress={() => handleStatusChange('PAUSED')}
                  style={styles.flex}
                />
              ) : spot.status === 'PAUSED' ? (
                <GradientButton
                  title="Resume Listing"
                  colors={Gradients.emerald}
                  loading={updateSpot.isPending}
                  onPress={() => handleStatusChange('ACTIVE')}
                  style={styles.flex}
                />
              ) : spot.status === 'DRAFT' ? (
                <GradientButton
                  title="Submit for Approval"
                  colors={Gradients.emerald}
                  loading={updateSpot.isPending}
                  onPress={() => handleStatusChange('PENDING_APPROVAL')}
                  style={styles.flex}
                />
              ) : (
                <Text style={styles.subText}>Current status: {spot.status.replace('_', ' ')}</Text>
              )}
            </View>
          </GradientCard>

          {/* Edit Details, Pricing & Booking Mode */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>Details, Pricing &amp; Approval Mode</Text>

            <Text style={styles.fieldLabel}>Title</Text>
            <TextInput value={title} onChangeText={setTitle} style={styles.input} placeholderTextColor={Palette.slate500} />

            <Text style={styles.fieldLabel}>Description</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              multiline
              style={styles.textArea}
              placeholder="Entry tips, landmark, gate info..."
              placeholderTextColor={Palette.slate500}
            />

            <View style={styles.grid2}>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>Hourly (₹)</Text>
                <TextInput value={hourly} onChangeText={setHourly} keyboardType="numeric" style={styles.input} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>Daily (₹)</Text>
                <TextInput value={daily} onChangeText={setDaily} keyboardType="numeric" style={styles.input} />
              </View>
            </View>

            <View style={styles.grid2}>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>Monthly (₹)</Text>
                <TextInput value={monthly} onChangeText={setMonthly} keyboardType="numeric" style={styles.input} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>Deposit (₹)</Text>
                <TextInput value={deposit} onChangeText={setDeposit} keyboardType="numeric" style={styles.input} />
              </View>
            </View>

            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text style={styles.switchTitle}>Instant Book</Text>
                <Text style={styles.subText}>
                  {instantBook
                    ? 'Auto-approves seekers immediately'
                    : 'Manual approval: you review driver & car first'}
                </Text>
              </View>
              <Switch
                value={instantBook}
                onValueChange={setInstantBook}
                trackColor={{ false: Palette.borderStrong, true: Palette.spruce900 }}
                thumbColor={Palette.white}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text style={styles.switchTitle}>EV Charging Available</Text>
                <Text style={styles.subText}>Allows seekers to log kWh charging sessions</Text>
              </View>
              <Switch
                value={hasEv}
                onValueChange={setHasEv}
                trackColor={{ false: Palette.borderStrong, true: Palette.teal }}
                thumbColor={Palette.white}
              />
            </View>

            <GradientButton
              title="Save Changes"
              colors={Gradients.brand}
              loading={updateSpot.isPending}
              onPress={handleSaveDetails}
            />
          </GradientCard>

          {/* Weekly Availability */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>Weekly Availability</Text>
            <View style={styles.dayRow}>
              {DAYS.map((d) => {
                const active = activeDays.includes(d.day);
                return (
                  <Pressable
                    key={d.day}
                    onPress={() => toggleDay(d.day)}
                    style={[styles.dayChip, active && styles.dayChipActive]}>
                    <Text style={[styles.dayText, active && styles.dayTextActive]}>{d.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.grid2}>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>Opens (HH:MM)</Text>
                <TextInput value={startTime} onChangeText={setStartTime} style={styles.input} placeholder="06:00" placeholderTextColor={Palette.slate500} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>Closes (HH:MM)</Text>
                <TextInput value={endTime} onChangeText={setEndTime} style={styles.input} placeholder="23:00" placeholderTextColor={Palette.slate500} />
              </View>
            </View>
            <GradientButton
              title="Update Schedule"
              colors={Gradients.emerald}
              loading={setAvailability.isPending}
              onPress={handleSaveSchedule}
            />
          </GradientCard>

          {/* Blackout Dates */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>Block Spot Temporarily</Text>
            <View style={styles.grid2}>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>Duration (hours from now)</Text>
                <TextInput value={blackoutHours} onChangeText={setBlackoutHours} keyboardType="numeric" style={styles.input} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.fieldLabel}>Reason (optional)</Text>
                <TextInput value={blackoutReason} onChangeText={setBlackoutReason} style={styles.input} placeholder="Guest visit" placeholderTextColor={Palette.slate500} />
              </View>
            </View>
            <GradientButton
              title="Add Blackout"
              colors={Gradients.cardRail}
              loading={addBlackout.isPending}
              onPress={handleAddBlackout}
            />
            {calendar?.blackouts && calendar.blackouts.length > 0 ? (
              <View style={styles.miniList}>
                {calendar.blackouts.map((b) => (
                  <View key={b.id} style={styles.miniItem}>
                    <Text style={styles.miniTitle}>{b.reason || 'Blocked'}</Text>
                    <Text style={styles.subText}>
                      {formatDateTime(b.startDatetime)} → {formatDateTime(b.endDatetime)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </GradientCard>

          {/* Upcoming Bookings */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>
              Upcoming Bookings ({calendar?.bookings?.length ?? 0})
            </Text>
            {calendar?.bookings && calendar.bookings.length > 0 ? (
              calendar.bookings.map((b) => (
                <Pressable
                  key={b.id}
                  onPress={() => router.push(ROUTES.BOOKING_DETAIL(b.id) as Href)}
                  style={styles.miniItem}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.miniTitle}>{b.bookingCode}</Text>
                    <Text style={styles.statusTag}>{b.status.replace(/_/g, ' ')}</Text>
                  </View>
                  <Text style={styles.subText}>
                    {formatDateTime(b.startTime)} → {formatDateTime(b.endTime)}
                  </Text>
                </Pressable>
              ))
            ) : (
              <Text style={styles.subText}>
                No upcoming bookings yet. Pricing: {formatINR(spot.pricing?.hourly ?? 0)}/hr.
              </Text>
            )}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  headerSub: { color: Palette.spruce700, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  previewText: { color: Palette.spruce900, fontSize: 11, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  scrollContent: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['2xl'], gap: Spacing.md },
  card: { padding: Spacing.base, gap: 10 },
  cardTitle: { color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  titleText: { color: Palette.ink, fontSize: FontSizes.lg, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  fieldLabel: { color: Palette.inkSecondary, fontSize: 11, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  subText: { color: Palette.inkMuted, fontSize: 11, lineHeight: 16 },
  input: {
    height: 42,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
    color: Palette.ink,
    paddingHorizontal: 12,
    fontSize: FontSizes.xs,
  },
  textArea: {
    minHeight: 64,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
    color: Palette.ink,
    padding: 10,
    fontSize: FontSizes.xs,
    textAlignVertical: 'top',
  },
  grid2: { flexDirection: 'row', gap: 10 },
  rowGap: { flexDirection: 'row', gap: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  switchTitle: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  dayChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
    alignItems: 'center',
  },
  dayChipActive: { backgroundColor: Palette.spruce900, borderColor: Palette.spruce900 },
  dayText: { color: Palette.inkSecondary, fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  dayTextActive: { color: Palette.white },
  miniList: { gap: 6, marginTop: 4 },
  miniItem: {
    padding: 10,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: 2,
  },
  miniTitle: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  statusTag: { color: Palette.spruce900, fontSize: 9, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
});
