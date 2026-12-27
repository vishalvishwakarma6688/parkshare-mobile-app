import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { authApi } from '@/api';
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
  useBlocks,
  useChangePhone,
  useDevices,
  useLogout,
  useRemoveDevice,
  useUnblockUser,
} from '@/hooks';
import { useAuthStore } from '@/store';
import { formatDateTime, getErrorMessage } from '@/utils';

export default function SecurityScreen() {
  const user = useAuthStore((s) => s.user);
  const devicesQuery = useDevices();
  const blocksQuery = useBlocks();
  const removeDevice = useRemoveDevice();
  const unblockUser = useUnblockUser();
  const changePhone = useChangePhone();
  const logout = useLogout();

  const [newPhone, setNewPhone] = useState('+91');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  const devices = devicesQuery.data?.data ?? [];
  const blocks = blocksQuery.data?.data ?? [];

  const handleSendOtp = async () => {
    const trimmed = newPhone.trim();
    if (trimmed.length < 10) {
      Alert.alert('Invalid Phone', 'Enter a valid phone number including country code.');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await authApi.sendOtp({ phone: trimmed, purpose: 'PHONE_CHANGE' });
      setDevOtp(res.data.devOtp ?? null);
      setOtpSent(true);
      Alert.alert('OTP Sent', `Verification code sent to ${trimmed}.`);
    } catch (err) {
      Alert.alert('Failed to Send OTP', getErrorMessage(err));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleChangePhone = () => {
    if (otp.trim().length < 4) {
      Alert.alert('Invalid OTP', 'Enter the 6-digit verification code.');
      return;
    }
    changePhone.mutate(
      { newPhone: newPhone.trim(), otp: otp.trim() },
      {
        onSuccess: () => {
          setOtpSent(false);
          setOtp('');
          setDevOtp(null);
          Alert.alert('Phone Updated', 'Your ParkShare mobile number has been updated.');
        },
        onError: (err) => Alert.alert('Change Failed', getErrorMessage(err)),
      }
    );
  };

  const handleRemoveDevice = (deviceId: string) => {
    Alert.alert('Revoke Device?', 'This device will be signed out of your account.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Revoke',
        style: 'destructive',
        onPress: () =>
          removeDevice.mutate(deviceId, {
            onError: (err) => Alert.alert('Error', getErrorMessage(err)),
          }),
      },
    ]);
  };

  const handleUnblock = (blockId: string, name?: string | null) => {
    unblockUser.mutate(blockId, {
      onSuccess: () => Alert.alert('Unblocked', `${name || 'User'} can interact with you again.`),
      onError: (err) => Alert.alert('Error', getErrorMessage(err)),
    });
  };

  const handleSignOutAll = () => {
    Alert.alert('Sign Out All Devices?', 'You will need to log in again with OTP on every device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out All',
        style: 'destructive',
        onPress: () =>
          logout.mutate(true, {
            onSettled: () => router.replace(ROUTES.WELCOME),
          }),
      },
    ]);
  };

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.PROFILE))}
            style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color={Palette.white} />
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.headerTitle}>Security &amp; Account</Text>
            <Text style={styles.headerSub}>Devices, blocked users &amp; phone change</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Change Phone Number */}
          <GradientCard colors={['#151C2F', '#0F172A']} style={styles.card}>
            <View style={styles.inlineRow}>
              <Ionicons name="call-outline" size={17} color={Palette.cyan400} />
              <Text style={styles.cardTitle}>Change Phone Number</Text>
            </View>
            <Text style={styles.subText}>Current: {user?.phone ?? '—'}</Text>

            <TextInput
              value={newPhone}
              onChangeText={setNewPhone}
              placeholder="+919876543210"
              placeholderTextColor={Palette.slate500}
              keyboardType="phone-pad"
              editable={!otpSent}
              style={styles.input}
            />

            {otpSent ? (
              <>
                {devOtp ? (
                  <Text style={styles.devOtpText}>Dev OTP: {devOtp}</Text>
                ) : null}
                <TextInput
                  value={otp}
                  onChangeText={(t) => setOtp(t.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit OTP"
                  placeholderTextColor={Palette.slate500}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={styles.input}
                />
                <GradientButton
                  title="Verify & Update Phone"
                  colors={Gradients.emerald}
                  loading={changePhone.isPending}
                  onPress={handleChangePhone}
                />
                <Pressable
                  onPress={() => {
                    setOtpSent(false);
                    setOtp('');
                    setDevOtp(null);
                  }}>
                  <Text style={styles.linkText}>Use a different number</Text>
                </Pressable>
              </>
            ) : (
              <GradientButton
                title="Send Verification OTP"
                colors={Gradients.brand}
                loading={sendingOtp}
                onPress={handleSendOtp}
              />
            )}
          </GradientCard>

          {/* Active Devices */}
          <GradientCard colors={['#151C2F', '#0F172A']} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.inlineRow}>
                <Ionicons name="phone-portrait-outline" size={17} color={Palette.indigo400} />
                <Text style={styles.cardTitle}>Active Devices ({devices.length})</Text>
              </View>
              <Pressable onPress={handleSignOutAll}>
                <Text style={styles.dangerLink}>Sign out all</Text>
              </Pressable>
            </View>

            {devicesQuery.isLoading ? (
              <ActivityIndicator color={Palette.indigo400} />
            ) : devices.length === 0 ? (
              <Text style={styles.subText}>No registered devices found.</Text>
            ) : (
              devices.map((dev) => (
                <View key={dev.id} style={styles.listRow}>
                  <View style={styles.flex}>
                    <Text style={styles.rowTitle}>
                      {dev.platform ? dev.platform.toUpperCase() : 'DEVICE'} •{' '}
                      {dev.deviceId.slice(0, 12)}
                    </Text>
                    <Text style={styles.subText}>Last active: {formatDateTime(dev.lastSeenAt)}</Text>
                  </View>
                  <Pressable onPress={() => handleRemoveDevice(dev.deviceId)} style={styles.removeBtn}>
                    <Text style={styles.removeText}>Revoke</Text>
                  </Pressable>
                </View>
              ))
            )}
          </GradientCard>

          {/* Blocked Users */}
          <GradientCard colors={['#151C2F', '#0F172A']} style={styles.card}>
            <View style={styles.inlineRow}>
              <Ionicons name="ban-outline" size={17} color={Palette.rose500} />
              <Text style={styles.cardTitle}>Blocked Users ({blocks.length})</Text>
            </View>

            {blocksQuery.isLoading ? (
              <ActivityIndicator color={Palette.indigo400} />
            ) : blocks.length === 0 ? (
              <Text style={styles.subText}>You have not blocked any users.</Text>
            ) : (
              blocks.map((block) => (
                <View key={block.id} style={styles.listRow}>
                  <View style={styles.flex}>
                    <Text style={styles.rowTitle}>{block.user?.name || 'User'}</Text>
                    {block.reason ? <Text style={styles.subText}>{block.reason}</Text> : null}
                  </View>
                  <Pressable
                    onPress={() => handleUnblock(block.id, block.user?.name)}
                    style={styles.unblockBtn}>
                    <Text style={styles.unblockText}>Unblock</Text>
                  </Pressable>
                </View>
              ))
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
  scrollContent: { paddingHorizontal: Spacing.base, paddingBottom: Spacing['2xl'], gap: Spacing.md },
  card: { padding: Spacing.base, gap: 10 },
  cardTitle: { color: Palette.white, fontSize: FontSizes.sm, fontWeight: FontWeights.bold },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  subText: { color: Palette.slate400, fontSize: 11 },
  input: {
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.slate700,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    color: Palette.white,
    paddingHorizontal: 12,
    fontSize: FontSizes.xs,
  },
  devOtpText: { color: Palette.emerald400, fontSize: FontSizes.xs, fontWeight: FontWeights.bold },
  linkText: { color: Palette.indigo400, fontSize: FontSizes.xs, textAlign: 'center', fontWeight: FontWeights.semibold },
  dangerLink: { color: Palette.rose500, fontSize: FontSizes.xs, fontWeight: FontWeights.bold },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.16)',
  },
  rowTitle: { color: Palette.white, fontSize: FontSizes.xs, fontWeight: FontWeights.bold },
  removeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
  },
  removeText: { color: Palette.rose500, fontSize: 11, fontWeight: FontWeights.bold },
  unblockBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  unblockText: { color: Palette.emerald400, fontSize: 11, fontWeight: FontWeights.bold },
});
