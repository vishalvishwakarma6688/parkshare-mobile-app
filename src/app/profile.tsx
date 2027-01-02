import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  Share,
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
import {
  useCreateTicket,
  useDeleteAccount,
  useFaqs,
  useLogout,
  useMyReferrals,
  useMyTickets,
  usePolicies,
  useProfile,
} from '@/hooks';
import { useAppStore, useAuthStore } from '@/store';
import { formatINR, getErrorMessage } from '@/utils';

export default function ProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);

  const profileQuery = useProfile();
  const referralsQuery = useMyReferrals();
  const faqsQuery = useFaqs();
  const policiesQuery = usePolicies();
  const ticketsQuery = useMyTickets();
  const createTicketMutation = useCreateTicket();
  const logoutMutation = useLogout();
  const deleteAccountMutation = useDeleteAccount();

  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketError, setTicketError] = useState<string | null>(null);

  const profile = profileQuery.data?.data ?? user;
  const referralData = referralsQuery.data?.data as
    | {
        referralCode?: string;
        rewardPerReferral?: number;
        stats?: { totalReferred: number; rewardedCount: number; totalEarned: number };
      }
    | undefined;
  const faqs = faqsQuery.data?.data ?? [];
  const policies = policiesQuery.data?.data as
    | {
        cancellation?: Record<string, string>;
        privacy?: string;
      }
    | undefined;
  const tickets = ticketsQuery.data?.data ?? [];

  const handleSubmitTicket = () => {
    if (ticketSubject.trim().length < 5) {
      setTicketError('Subject must be at least 5 characters.');
      return;
    }
    if (ticketMessage.trim().length < 10) {
      setTicketError('Please describe your issue (min 10 characters).');
      return;
    }
    setTicketError(null);
    Keyboard.dismiss();

    createTicketMutation.mutate(
      {
        category: 'OTHER',
        subject: ticketSubject.trim(),
        message: ticketMessage.trim(),
        priority: 'NORMAL',
      },
      {
        onSuccess: (res) => {
          setTicketSubject('');
          setTicketMessage('');
          Alert.alert('Ticket Submitted', `Support ticket ${res.data.ticketCode} created.`);
        },
        onError: (err) => setTicketError(getErrorMessage(err)),
      }
    );
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Do you want to sign out of ParkShare?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () =>
          logoutMutation.mutate(false, {
            onSettled: () => router.replace(ROUTES.WELCOME),
          }),
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account (DPDP Act)',
      'This will anonymize your personal data and revoke all sessions. Active bookings must be closed first.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete My Account',
          style: 'destructive',
          onPress: () =>
            deleteAccountMutation.mutate(undefined, {
              onSuccess: () => router.replace(ROUTES.WELCOME),
              onError: (err) => Alert.alert('Cannot Delete', getErrorMessage(err)),
            }),
        },
      ]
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
            <Text style={styles.headerTitle}>Profile &amp; Help</Text>
            <Text style={styles.headerSub}>Account, referrals, FAQs &amp; support</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* User Profile Card — Minimalist White Card matching admin-web */}
          <GradientCard style={styles.heroCard}>
            <View style={styles.userRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(profile?.name?.[0] ?? 'P').toUpperCase()}
                </Text>
              </View>
              <View style={styles.flex}>
                <Text style={styles.userName}>{profile?.name ?? 'ParkShare User'}</Text>
                <Text style={styles.userPhone}>{profile?.phone ?? ''}</Text>
                {profile?.email ? <Text style={styles.userEmail}>{profile.email}</Text> : null}
              </View>
              <View style={styles.trustPill}>
                <Ionicons name="shield-checkmark" size={12} color={Palette.spruce700} />
                <Text style={styles.trustText}>
                  {(profile?.trustLevel ?? 'BASIC').replace('_', ' ')}
                </Text>
              </View>
            </View>

            <View style={styles.heroDivider} />

            {/* Quick Links — minimalist 3×2 grid */}
            <View style={styles.quickRow}>
              {[
                { label: 'Vehicles', icon: 'car-outline' as const, route: ROUTES.KYC_VEHICLES },
                { label: 'KYC', icon: 'document-text-outline' as const, route: `${ROUTES.KYC_VEHICLES}?tab=kyc` },
                { label: 'Bookings', icon: 'calendar-outline' as const, route: ROUTES.BOOKINGS },
                { label: 'Passes', icon: 'repeat-outline' as const, route: ROUTES.PASSES_ALERTS },
                { label: 'Wallet', icon: 'wallet-outline' as const, route: ROUTES.WALLET },
                { label: 'Security', icon: 'lock-closed-outline' as const, route: ROUTES.SECURITY },
              ].map((item) => (
                <Pressable
                  key={item.label}
                  onPress={() => router.push(item.route as Href)}
                  style={({ pressed }) => [styles.quickLink, pressed && styles.pressed]}>
                  <Ionicons name={item.icon} size={20} color={Palette.spruce900} />
                  <Text style={styles.quickLinkText} numberOfLines={1}>
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </GradientCard>

          {/* Language Preference */}
          <GradientCard style={styles.card}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.cardTitle}>App Language</Text>
                <Text style={styles.cardSub}>Switch display preference</Text>
              </View>
              <View style={styles.langPill}>
                <Pressable
                  onPress={() => setLanguage('en')}
                  style={[styles.langBtn, language === 'en' && styles.langBtnActive]}>
                  <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>
                    EN
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setLanguage('hi')}
                  style={[styles.langBtn, language === 'hi' && styles.langBtnActive]}>
                  <Text style={[styles.langText, language === 'hi' && styles.langTextActive]}>
                    हिंदी
                  </Text>
                </Pressable>
              </View>
            </View>
          </GradientCard>

          {/* Security & Account */}
          <GradientCard style={styles.card}>
            <Pressable
              onPress={() => router.push(ROUTES.SECURITY as Href)}
              style={styles.rowBetween}>
              <View style={styles.rowTitle}>
                <Ionicons name="lock-closed-outline" size={18} color={Palette.cyan400} />
                <View>
                  <Text style={styles.cardTitle}>Security &amp; Account</Text>
                  <Text style={styles.cardSub}>Active devices, blocked users &amp; change phone</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={Palette.slate400} />
            </Pressable>
          </GradientCard>

          {/* Referrals Card */}
          <GradientCard style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.rowTitle}>
                <Ionicons name="gift" size={18} color={Palette.amber400} />
                <Text style={styles.cardTitle}>Refer &amp; Earn</Text>
              </View>
              <Text style={styles.rewardTag}>
                {formatINR(referralData?.rewardPerReferral ?? 200)} / host
              </Text>
            </View>

            <View style={styles.codeBox}>
              <Text style={styles.codeLabel}>Your Referral Code</Text>
              <Text style={styles.codeValue}>
                {referralsQuery.isLoading ? '...' : referralData?.referralCode ?? '—'}
              </Text>
            </View>

            <View style={styles.refStatsRow}>
              <View style={styles.refStat}>
                <Text style={styles.refVal}>{referralData?.stats?.totalReferred ?? 0}</Text>
                <Text style={styles.refLbl}>Invited</Text>
              </View>
              <View style={styles.refStat}>
                <Text style={styles.refVal}>{referralData?.stats?.rewardedCount ?? 0}</Text>
                <Text style={styles.refLbl}>Rewarded</Text>
              </View>
              <View style={styles.refStat}>
                <Text style={[styles.refVal, { color: Palette.emerald400 }]}>
                  {formatINR(referralData?.stats?.totalEarned ?? 0)}
                </Text>
                <Text style={styles.refLbl}>Earned</Text>
              </View>
            </View>

            {referralData?.referralCode ? (
              <GradientButton
                title="Share Invite Code"
                colors={Gradients.emerald}
                leftIcon={<Ionicons name="share-social-outline" size={16} color={Palette.white} />}
                onPress={() => {
                  Share.share({
                    message: `Park smarter with ParkShare! Use my referral code ${referralData.referralCode} when signing up to unlock rewards.`,
                  }).catch(() => undefined);
                }}
              />
            ) : null}
          </GradientCard>

          {/* FAQs Accordion */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>Frequently Asked Questions</Text>
            {faqsQuery.isLoading ? (
              <ActivityIndicator color={Palette.indigo400} />
            ) : (
              faqs.map((faq) => {
                const open = openFaqId === faq.id;
                return (
                  <Pressable
                    key={faq.id}
                    onPress={() => setOpenFaqId(open ? null : faq.id)}
                    style={styles.faqItem}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.faqQ}>{faq.question}</Text>
                      <Ionicons
                        name={open ? 'chevron-up' : 'chevron-down'}
                        size={16}
                        color={Palette.slate400}
                      />
                    </View>
                    {open ? <Text style={styles.faqA}>{faq.answer}</Text> : null}
                  </Pressable>
                );
              })
            )}
          </GradientCard>

          {/* Policies Summary */}
          {policies?.privacy ? (
            <GradientCard style={styles.card}>
              <Text style={styles.cardTitle}>Privacy &amp; Policies</Text>
              <Text style={styles.policyText}>{policies.privacy}</Text>
            </GradientCard>
          ) : null}

          {/* Support Ticket Form */}
          <GradientCard style={styles.card}>
            <Text style={styles.cardTitle}>Contact Support</Text>
            <AppTextInput
              label="Subject"
              placeholder="e.g. Issue with payout or spot entry"
              value={ticketSubject}
              onChangeText={setTicketSubject}
            />
            <AppTextInput
              label="Message"
              placeholder="Describe how we can help..."
              value={ticketMessage}
              onChangeText={setTicketMessage}
            />
            {ticketError ? <Text style={styles.errText}>{ticketError}</Text> : null}
            <GradientButton
              title="Submit Ticket"
              loading={createTicketMutation.isPending}
              onPress={handleSubmitTicket}
              rightIcon={<Ionicons name="send" size={16} color={Palette.white} />}
            />

            {tickets.length > 0 ? (
              <View style={styles.ticketList}>
                <Text style={styles.cardSub}>Recent Tickets ({tickets.length})</Text>
                {tickets.slice(0, 3).map((t) => (
                  <View key={t.id} style={styles.ticketItem}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.ticketCode}>{t.ticketCode}</Text>
                      <Text style={styles.ticketStatus}>{t.status}</Text>
                    </View>
                    <Text style={styles.ticketSubject} numberOfLines={1}>
                      {t.subject}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </GradientCard>

          {/* Account Actions */}
          <View style={styles.dangerStack}>
            <Pressable
              onPress={handleLogout}
              disabled={logoutMutation.isPending}
              style={styles.logoutBtn}>
              <Ionicons name="log-out-outline" size={18} color={Palette.white} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </Pressable>

            <Pressable
              onPress={handleDeleteAccount}
              disabled={deleteAccountMutation.isPending}
              style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={16} color={Palette.rose500} />
              <Text style={styles.deleteText}>Delete Account (DPDP Act)</Text>
            </Pressable>
          </View>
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
  headerTitle: { color: Palette.ink, fontSize: FontSizes.xl, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  headerSub: { color: Palette.inkMuted, fontSize: FontSizes.xs },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.md,
  },
  heroCard: {
    padding: Spacing.base,
    gap: Spacing.md,
  },
  heroDivider: {
    height: 1,
    backgroundColor: Palette.border,
  },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Palette.white, fontSize: FontSizes.lg, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  userName: { color: Palette.ink, fontSize: FontSizes.lg, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  userPhone: { color: Palette.inkSecondary, fontSize: FontSizes.xs, marginTop: 1 },
  userEmail: { color: Palette.inkMuted, fontSize: 11, marginTop: 1 },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  trustText: { color: Palette.spruce700, fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  quickLink: {
    width: '31.5%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: Radii.md,
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  quickLinkText: { color: Palette.ink, fontSize: 12, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  card: { padding: Spacing.base, gap: 12 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  cardSub: { color: Palette.inkMuted, fontSize: FontSizes.xs },
  langPill: {
    flexDirection: 'row',
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.full,
    padding: 3,
    gap: 2,
  },
  langBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: Radii.full },
  langBtnActive: { backgroundColor: Palette.spruce900 },
  langText: { color: Palette.inkSecondary, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  langTextActive: { color: Palette.white },
  rewardTag: { color: Palette.spruce700, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  codeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.spruce50,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  codeLabel: { color: Palette.inkSecondary, fontSize: FontSizes.xs },
  codeValue: {
    color: Palette.spruce900,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
    letterSpacing: 1,
  },
  refStatsRow: { flexDirection: 'row', gap: 8 },
  refStat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    paddingVertical: 8,
  },
  refVal: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold},
  refLbl: { color: Palette.inkMuted, fontSize: 10 },
  faqItem: {
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 10,
    gap: 6,
  },
  faqQ: { flex: 1, color: Palette.ink, fontSize: FontSizes.sm, fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold},
  faqA: { color: Palette.inkSecondary, fontSize: FontSizes.xs, lineHeight: 18 },
  policyText: { color: Palette.inkSecondary, fontSize: FontSizes.xs, lineHeight: 18 },
  errText: { color: Palette.red500, fontSize: FontSizes.xs },
  ticketList: { borderTopWidth: 1, borderTopColor: Palette.border, paddingTop: 10, gap: 6 },
  ticketItem: {
    backgroundColor: Palette.surfaceSubtle,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: Radii.md,
    padding: 10,
    gap: 2,
  },
  ticketCode: { color: Palette.spruce900, fontSize: 11, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  ticketStatus: { color: Palette.spruce700, fontSize: 10, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  ticketSubject: { color: Palette.ink, fontSize: FontSizes.xs },
  dangerStack: { gap: 10, marginTop: 4 },
  logoutBtn: {
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Palette.rail,
    borderWidth: 1,
    borderColor: Palette.railBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: Palette.white, fontSize: FontSizes.sm, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  deleteBtn: {
    height: 40,
    borderRadius: Radii.md,
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: Palette.dangerBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deleteText: { color: Palette.red500, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  pressed: { opacity: 0.8 },
});
