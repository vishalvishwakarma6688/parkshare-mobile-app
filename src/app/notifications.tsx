import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import React, { useState } from 'react';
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
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks';
import type { NotificationItem } from '@/types';
import { formatDateTime } from '@/utils';

const getNotificationIcon = (
  type: string
): { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string } => {
  if (type.includes('PAYOUT') || type.includes('REFERRAL')) {
    return { icon: 'wallet', color: Palette.spruce700, bg: Palette.spruce50 };
  }
  if (type.includes('SOS') || type.includes('OVERSTAY') || type.includes('DISPUTE')) {
    return { icon: 'warning', color: Palette.red500, bg: Palette.dangerSoft };
  }
  if (type.includes('KYC') || type.includes('LISTING')) {
    return { icon: 'shield-checkmark', color: Palette.teal, bg: '#F0FDFA' };
  }
  if (type.includes('WAITLIST')) {
    return { icon: 'location', color: Palette.amber500, bg: Palette.amberSoft };
  }
  if (type.includes('BOOKING') || type.includes('REMINDER') || type.includes('MONTHLY_PASS')) {
    return { icon: 'calendar', color: Palette.spruce900, bg: Palette.spruce50 };
  }
  return { icon: 'notifications', color: Palette.inkSecondary, bg: Palette.surfaceMuted };
};

export default function NotificationsScreen() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const notificationsQuery = useNotifications(unreadOnly);
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();

  const items: NotificationItem[] = notificationsQuery.data?.data ?? [];
  const unreadCount = Number(notificationsQuery.data?.meta?.unreadCount ?? 0);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await notificationsQuery.refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const handlePressItem = (item: NotificationItem) => {
    if (!item.readAt) {
      markReadMutation.mutate(item.id);
    }

    const payload = item.payload ?? {};
    if (typeof payload.spotId === 'string') {
      router.push(ROUTES.SPOT_DETAIL(payload.spotId) as Href);
    } else if (item.type.includes('PAYOUT') || item.type.includes('REFERRAL')) {
      router.push(ROUTES.WALLET);
    } else if (item.type.includes('KYC')) {
      router.push(`${ROUTES.KYC_VEHICLES}?tab=kyc` as Href);
    } else if (item.type.includes('BOOKING') || item.type.includes('REMINDER') || item.type.includes('OVERSTAY')) {
      router.push(ROUTES.BOOKINGS);
    }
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
            <Text style={styles.headerTitle}>Notifications</Text>
            <Text style={styles.headerSub}>
              {unreadCount > 0 ? `${unreadCount} unread updates` : 'You are all caught up'}
            </Text>
          </View>
          {unreadCount > 0 ? (
            <Pressable
              onPress={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
              style={styles.markAllBtn}>
              <Text style={styles.markAllText}>Read all</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Filter Bar */}
        <View style={styles.filterWrap}>
          <View style={styles.filterBar}>
            <Pressable
              onPress={() => setUnreadOnly(false)}
              style={[styles.filterBtn, !unreadOnly && styles.filterBtnActive]}>
              <Text style={[styles.filterText, !unreadOnly && styles.filterTextActive]}>All</Text>
            </Pressable>
            <Pressable
              onPress={() => setUnreadOnly(true)}
              style={[styles.filterBtn, unreadOnly && styles.filterBtnActive]}>
              <Text style={[styles.filterText, unreadOnly && styles.filterTextActive]}>
                Unread ({unreadCount})
              </Text>
            </Pressable>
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
          {notificationsQuery.isLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={Palette.indigo400} />
              <Text style={styles.mutedText}>Loading notifications...</Text>
            </View>
          ) : items.length === 0 ? (
            <GradientCard style={styles.emptyCard}>
              <Ionicons name="notifications-off-outline" size={32} color={Palette.spruce900} />
              <Text style={styles.emptyTitle}>
                {unreadOnly ? 'No unread notifications' : 'No notifications yet'}
              </Text>
              <Text style={styles.emptySub}>
                Booking requests, check-ins, reminders, and payouts will show up here live.
              </Text>
            </GradientCard>
          ) : (
            <View style={styles.list}>
              {items.map((item) => {
                const visual = getNotificationIcon(item.type);
                const isUnread = !item.readAt;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handlePressItem(item)}
                    style={({ pressed }) => [pressed && styles.pressed]}>
                    <GradientCard style={isUnread ? styles.cardUnread : styles.card}>
                      <View style={styles.row}>
                        <View style={[styles.iconBox, { backgroundColor: visual.bg }]}>
                          <Ionicons name={visual.icon} size={19} color={visual.color} />
                        </View>
                        <View style={styles.flex}>
                          <View style={styles.titleRow}>
                            <Text style={styles.title} numberOfLines={1}>
                              {item.title}
                            </Text>
                            {isUnread ? <View style={styles.unreadDot} /> : null}
                          </View>
                          <Text style={styles.body}>{item.body}</Text>
                          <Text style={styles.time}>{formatDateTime(item.createdAt)}</Text>
                        </View>
                      </View>
                    </GradientCard>
                  </Pressable>
                );
              })}
            </View>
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
  headerSub: { color: Palette.inkMuted, fontSize: FontSizes.xs },
  markAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  markAllText: {
    color: Palette.spruce900,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  filterWrap: {
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.md,
  },
  filterBar: {
    flexDirection: 'row',
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 4,
    gap: 4,
  },
  filterBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.md,
    alignItems: 'center',
  },
  filterBtnActive: { backgroundColor: Palette.spruce900 },
  filterText: { color: Palette.inkSecondary, fontSize: FontSizes.xs, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  filterTextActive: { color: Palette.white },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
  },
  list: { gap: 10 },
  card: { padding: Spacing.md },
  cardUnread: { padding: Spacing.md, borderColor: Palette.spruce900, backgroundColor: Palette.spruce50 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    color: Palette.ink,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce700,
    flexShrink: 0,
  },
  body: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    lineHeight: 18,
    marginTop: 2,
  },
  time: {
    color: Palette.inkMuted,
    fontSize: 10,
    marginTop: 5,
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
  emptyTitle: { color: Palette.ink, fontSize: FontSizes.base, fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold},
  emptySub: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    textAlign: 'center',
    lineHeight: 18,
  },
  pressed: { opacity: 0.85 },
});
