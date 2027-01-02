import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppTextInput, GradientButton, GradientCard } from '@/components/common';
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
import { useMyPoints, usePublicConfig, useRequestPayout, useWallet } from '@/hooks';
import type { Payout } from '@/types';
import { formatDateTime, formatINR, getErrorMessage } from '@/utils';

type PayoutMode = 'STANDARD' | 'INSTANT';

const STATUS_BADGE: Record<Payout['status'], { bg: string; color: string }> = {
  REQUESTED: { bg: Palette.amberSoft, color: Palette.amber500 },
  PROCESSING: { bg: Palette.infoSoft, color: Palette.info },
  PAID: { bg: Palette.spruce50, color: Palette.spruce700 },
  FAILED: { bg: Palette.dangerSoft, color: Palette.red500 },
};

const PRESET_AMOUNTS = [200, 500, 1000];

export default function WalletScreen() {
  const walletQuery = useWallet();
  const pointsQuery = useMyPoints();
  const configQuery = usePublicConfig();
  const payoutMutation = useRequestPayout();
  const pointsData = pointsQuery.data?.data;

  const [amountText, setAmountText] = useState('');
  const [destination, setDestination] = useState('');
  const [mode, setMode] = useState<PayoutMode>('STANDARD');
  const [formError, setFormError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const wallet = walletQuery.data?.data?.wallet;
  const payouts: Payout[] = walletQuery.data?.data?.payouts ?? [];
  const balance = wallet?.balance ?? 0;
  const hold = wallet?.hold ?? 0;

  const instantFeePercent = useMemo(() => {
    const configs = configQuery.data?.data ?? [];
    const entry = configs.find((c) => c.key === 'instant_payout_fee_percent');
    const num = Number(entry?.value);
    return Number.isFinite(num) && num >= 0 ? num : 1.5;
  }, [configQuery.data?.data]);

  const parsedAmount = Number(amountText) || 0;
  const estimatedFee =
    mode === 'INSTANT' ? Math.round(parsedAmount * instantFeePercent) / 100 : 0;
  const estimatedNet = Math.max(0, Math.round((parsedAmount - estimatedFee) * 100) / 100);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([walletQuery.refetch(), pointsQuery.refetch()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleWithdraw = () => {
    if (parsedAmount <= 0) {
      setFormError('Enter a valid withdrawal amount.');
      return;
    }
    if (parsedAmount > balance) {
      setFormError(`Amount exceeds your available balance (${formatINR(balance)}).`);
      return;
    }
    if (destination.trim() && destination.trim().length < 4) {
      setFormError('Enter a valid UPI ID or bank reference.');
      return;
    }

    setFormError(null);
    Keyboard.dismiss();

    payoutMutation.mutate(
      {
        amount: parsedAmount,
        mode,
        ...(destination.trim() ? { destination: destination.trim() } : {}),
      },
      {
        onSuccess: (res) => {
          setAmountText('');
          Alert.alert(
            'Withdrawal Requested!',
            `Amount: ${formatINR(res.data.amount)}\nFee: ${formatINR(res.data.fee)}\nNet Payout: ${formatINR(res.data.netAmount)}`
          );
        },
      }
    );
  };

  const apiError = payoutMutation.isError ? getErrorMessage(payoutMutation.error) : null;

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
            <Text style={styles.headerTitle}>Wallet &amp; Payouts</Text>
            <Text style={styles.headerSub}>Track earnings &amp; withdraw to UPI / bank</Text>
          </View>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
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
            {/* Wallet Hero Card — Obsidian Pine signature card */}
            <LinearGradient
              colors={Gradients.cardRail}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}>
              <View style={styles.heroTop}>
                <View>
                  <Text style={styles.heroLabel}>Available Balance</Text>
                  {walletQuery.isLoading ? (
                    <ActivityIndicator color={Palette.white} style={{ marginTop: 8 }} />
                  ) : (
                    <Text style={styles.heroBalance}>{formatINR(balance)}</Text>
                  )}
                </View>
                <View style={styles.walletIcon}>
                  <Ionicons name="wallet" size={24} color={Palette.emerald400} />
                </View>
              </View>

              <View style={styles.holdStrip}>
                <Ionicons name="lock-closed-outline" size={14} color={Palette.indigo100} />
                <Text style={styles.holdText}>
                  Escrow Hold: <Text style={styles.holdValue}>{formatINR(hold)}</Text>
                </Text>
              </View>
            </LinearGradient>

            {/* ParkCoins Loyalty Points Card */}
            <GradientCard style={styles.formCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="sparkles" size={18} color={Palette.amber500} />
                  <Text style={styles.sectionTitle}>ParkCoins Rewards</Text>
                </View>
                <Text style={{ color: Palette.spruce700, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold}}>
                  ≈ {formatINR(pointsData?.inrValue ?? 0)}
                </Text>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Text style={{ color: Palette.spruce900, fontSize: 28, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold}}>
                  {pointsData?.balance ?? 0}
                </Text>
                <Text style={{ color: Palette.inkMuted, fontSize: FontSizes.xs }}>ParkCoins</Text>
              </View>

              <Text style={{ color: Palette.inkSecondary, fontSize: 11, lineHeight: 16 }}>
                Earn {pointsData?.config.earnPercent ?? 5}% back on completed bookings &amp;{' '}
                {pointsData?.config.reviewBonus ?? 25} bonus coins per review.{' '}
                {pointsData?.config.pointsPerRupee ?? 10} coins = ₹1 (up to{' '}
                {pointsData?.config.maxRedeemPercent ?? 25}% off).
              </Text>

              {pointsData?.transactions && pointsData.transactions.length > 0 ? (
                <View style={{ gap: 6, marginTop: 4 }}>
                  {pointsData.transactions.slice(0, 5).map((txn) => (
                    <View
                      key={txn.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        paddingTop: 8,
                        borderTopWidth: 1,
                        borderTopColor: Palette.border,
                      }}>
                      <View style={styles.flex}>
                        <Text style={{ color: Palette.ink, fontSize: 12, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold}} numberOfLines={1}>
                          {txn.description}
                        </Text>
                        <Text style={{ color: Palette.inkMuted, fontSize: 10 }}>
                          {formatDateTime(txn.createdAt)}
                        </Text>
                      </View>
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
                          color: txn.points >= 0 ? Palette.spruce700 : Palette.red500,
                        }}>
                        {txn.points >= 0 ? `+${txn.points}` : txn.points}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </GradientCard>

            {/* Request Withdrawal Form */}
            <GradientCard style={styles.formCard}>
              <Text style={styles.sectionTitle}>Withdraw Earnings</Text>

              <AppTextInput
                label="Amount (₹) *"
                prefix="₹"
                placeholder="500"
                keyboardType="decimal-pad"
                value={amountText}
                onChangeText={(text) => {
                  setAmountText(text.replace(/[^0-9.]/g, ''));
                  if (formError) setFormError(null);
                }}
              />

              {/* Quick Preset Chips */}
              <View style={styles.chipRow}>
                {PRESET_AMOUNTS.map((amt) => (
                  <Pressable
                    key={amt}
                    onPress={() => setAmountText(String(amt))}
                    style={styles.presetChip}>
                    <Text style={styles.presetText}>₹{amt}</Text>
                  </Pressable>
                ))}
                <Pressable
                  onPress={() => setAmountText(balance > 0 ? String(balance) : '')}
                  style={[styles.presetChip, styles.presetMax]}>
                  <Text style={[styles.presetText, { color: Palette.emerald400 }]}>Max</Text>
                </Pressable>
              </View>

              <AppTextInput
                label="UPI ID / Bank Ref (Optional)"
                placeholder="e.g. name@upi"
                autoCapitalize="none"
                leftIcon={<Ionicons name="at-outline" size={18} color={Palette.slate400} />}
                value={destination}
                onChangeText={setDestination}
              />

              {/* Mode Selector */}
              <Text style={styles.fieldLabel}>Payout Speed</Text>
              <View style={styles.modeRow}>
                <Pressable
                  onPress={() => setMode('STANDARD')}
                  style={[styles.modeCard, mode === 'STANDARD' && styles.modeCardActive]}>
                  <Text style={styles.modeTitle}>Standard (T+1)</Text>
                  <Text style={styles.modeSub}>Free • ₹0 fee</Text>
                </Pressable>
                <Pressable
                  onPress={() => setMode('INSTANT')}
                  style={[styles.modeCard, mode === 'INSTANT' && styles.modeCardActiveInstant]}>
                  <Text style={styles.modeTitle}>Instant</Text>
                  <Text style={styles.modeSub}>{instantFeePercent}% fee</Text>
                </Pressable>
              </View>

              {/* Fee Summary */}
              {parsedAmount > 0 ? (
                <View style={styles.summaryBox}>
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>Withdrawal Amount</Text>
                    <Text style={styles.sumVal}>{formatINR(parsedAmount)}</Text>
                  </View>
                  <View style={styles.sumRow}>
                    <Text style={styles.sumLabel}>Processing Fee</Text>
                    <Text style={styles.sumVal}>{formatINR(estimatedFee)}</Text>
                  </View>
                  <View style={styles.sumDivider} />
                  <View style={styles.sumRow}>
                    <Text style={styles.netLabel}>You Receive</Text>
                    <Text style={styles.netVal}>{formatINR(estimatedNet)}</Text>
                  </View>
                </View>
              ) : null}

              {formError || apiError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={16} color={Palette.rose500} />
                  <Text style={styles.errorBannerText}>{formError ?? apiError}</Text>
                </View>
              ) : null}

              <GradientButton
                title="Withdraw Funds"
                colors={Gradients.emerald}
                loading={payoutMutation.isPending}
                disabled={balance <= 0}
                onPress={handleWithdraw}
                rightIcon={<Ionicons name="arrow-up-circle-outline" size={18} color={Palette.white} />}
              />
            </GradientCard>

            {/* Payout History */}
            <Text style={styles.sectionTitle}>Payout History</Text>
            {payouts.length === 0 ? (
              <GradientCard style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={28} color={Palette.spruce900} />
                <Text style={styles.emptyText}>No withdrawal requests yet.</Text>
              </GradientCard>
            ) : (
              <View style={styles.list}>
                {payouts.map((p) => {
                  const badge = STATUS_BADGE[p.status] ?? STATUS_BADGE.REQUESTED;
                  return (
                    <GradientCard key={p.id} style={styles.payoutCard}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.payoutAmt}>{formatINR(p.netAmount || p.amount)}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                          <Text style={[styles.statusText, { color: badge.color }]}>{p.status}</Text>
                        </View>
                      </View>
                      <Text style={styles.payoutMeta}>
                        {p.mode} • Fee: {formatINR(p.fee)}
                        {p.destination ? ` • ${p.destination}` : ''}
                      </Text>
                      <Text style={styles.payoutDate}>
                        {formatDateTime(p.requestedAt)}
                        {p.bankRef ? ` • Ref: ${p.bankRef}` : ''}
                      </Text>
                    </GradientCard>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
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
  headerSub: { color: Palette.inkMuted, fontSize: FontSizes.xs },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.md,
  },
  heroCard: {
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Palette.railBorder,
    gap: Spacing.md,
    overflow: 'hidden',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLabel: { color: Palette.railMuted, fontSize: FontSizes.xs, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  heroBalance: {
    color: Palette.white,
    fontSize: FontSizes['3xl'],
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
    marginTop: 2,
  },
  walletIcon: {
    width: 48,
    height: 48,
    borderRadius: Radii.lg,
    backgroundColor: 'rgba(34, 197, 94, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  holdStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  holdText: { color: '#D1D8D4', fontSize: FontSizes.xs },
  holdValue: { color: Palette.white, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  formCard: { padding: Spacing.base, gap: Spacing.md },
  sectionTitle: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  chipRow: { flexDirection: 'row', gap: 8 },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  presetMax: { borderColor: Palette.spruceBorder, backgroundColor: Palette.spruce50 },
  presetText: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  fieldLabel: { color: Palette.inkSecondary, fontSize: FontSizes.sm, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  modeRow: { flexDirection: 'row', gap: 10 },
  modeCard: {
    flex: 1,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
    gap: 2,
  },
  modeCardActive: { borderColor: Palette.spruce900, backgroundColor: Palette.spruce50 },
  modeCardActiveInstant: { borderColor: Palette.spruce700, backgroundColor: Palette.spruce50 },
  modeTitle: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  modeSub: { color: Palette.inkSecondary, fontSize: 11 },
  summaryBox: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.md,
    padding: Spacing.md,
    gap: 6,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sumLabel: { color: Palette.inkSecondary, fontSize: FontSizes.xs },
  sumVal: { color: Palette.ink, fontSize: FontSizes.xs, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  sumDivider: { height: 1, backgroundColor: Palette.border, marginVertical: 4 },
  netLabel: { color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  netVal: { color: Palette.spruce900, fontSize: FontSizes.base, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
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
  emptyCard: { alignItems: 'center', gap: 8, paddingVertical: Spacing.lg },
  emptyText: { color: Palette.inkMuted, fontSize: FontSizes.xs },
  list: { gap: 10 },
  payoutCard: { padding: Spacing.md, gap: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payoutAmt: { color: Palette.white, fontSize: FontSizes.base, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: Radii.full },
  statusText: { fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  payoutMeta: { color: Palette.slate300, fontSize: FontSizes.xs },
  payoutDate: { color: Palette.slate400, fontSize: 11 },
  pressed: { opacity: 0.8 },
});
