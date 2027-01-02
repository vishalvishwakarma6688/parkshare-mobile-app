import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientButton, GradientCard } from '@/components/common';
import {
  APP_CONFIG,
  FontSizes,
  FontWeights,
  Palette,
  Radii,
  ROUTES,
  Shadows,
  Spacing,
  STORAGE_KEYS,
  FontFamilies,
} from '@/constants';
import { useSendOtp, useVerifyOtp } from '@/hooks';
import { getErrorMessage, localStorageUtil } from '@/utils';

const getOrCreateDeviceId = async (): Promise<string> => {
  const existing = await localStorageUtil.getItem(STORAGE_KEYS.DEVICE_ID);
  if (existing) return existing;
  const generated = `ps-${Platform.OS}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  await localStorageUtil.setItem(STORAGE_KEYS.DEVICE_ID, generated);
  return generated;
};

export default function VerifyOtpScreen() {
  const params = useLocalSearchParams<{ phone?: string; devOtp?: string }>();
  const phone = params.phone ?? '';
  const [devOtpHint, setDevOtpHint] = useState<string | undefined>(params.devOtp);

  const [digits, setDigits] = useState<string[]>(Array(APP_CONFIG.OTP_LENGTH).fill(''));
  const [activeIndex, setActiveIndex] = useState(0);
  const [resendSeconds, setResendSeconds] = useState<number>(APP_CONFIG.OTP_RESEND_SECONDS);

  const inputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);
  const verifyOtpMutation = useVerifyOtp();
  const resendOtpMutation = useSendOtp();

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const otpValue = digits.join('');

  const handleDigitChange = (text: string, index: number) => {
    const clean = text.replace(/\D/g, '');

    if (clean.length > 1) {
      const nextDigits = Array(APP_CONFIG.OTP_LENGTH).fill('');
      clean
        .slice(0, APP_CONFIG.OTP_LENGTH)
        .split('')
        .forEach((char, idx) => {
          nextDigits[idx] = char;
        });
      setDigits(nextDigits);
      const focusIdx = Math.min(clean.length, APP_CONFIG.OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      setActiveIndex(focusIdx);
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = clean;
    setDigits(nextDigits);

    if (clean && index < APP_CONFIG.OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
      setActiveIndex(index + 1);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const nextDigits = [...digits];
      nextDigits[index - 1] = '';
      setDigits(nextDigits);
      inputRefs.current[index - 1]?.focus();
      setActiveIndex(index - 1);
    }
  };

  const handleFillDevOtp = () => {
    if (!devOtpHint) return;
    const chars = devOtpHint.slice(0, APP_CONFIG.OTP_LENGTH).split('');
    const nextDigits = Array(APP_CONFIG.OTP_LENGTH).fill('');
    chars.forEach((c, idx) => {
      nextDigits[idx] = c;
    });
    setDigits(nextDigits);
    setActiveIndex(APP_CONFIG.OTP_LENGTH - 1);
  };

  const handleVerify = async () => {
    if (!phone || otpValue.length !== APP_CONFIG.OTP_LENGTH) return;
    Keyboard.dismiss();

    const deviceId = await getOrCreateDeviceId();
    const platform: 'android' | 'ios' | 'web' =
      Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';

    verifyOtpMutation.mutate(
      { phone, otp: otpValue, deviceId, platform },
      {
        onSuccess: (res) => {
          if (!res.data.isNewUser && res.data.user.name) {
            router.replace(ROUTES.HOME);
          } else {
            router.replace(ROUTES.ROLE_SELECT);
          }
        },
      }
    );
  };

  const handleResend = () => {
    if (!phone || resendSeconds > 0 || resendOtpMutation.isPending) return;
    resendOtpMutation.mutate(
      { phone, purpose: 'LOGIN' },
      {
        onSuccess: (res) => {
          setResendSeconds(APP_CONFIG.OTP_RESEND_SECONDS);
          setDigits(Array(APP_CONFIG.OTP_LENGTH).fill(''));
          setDevOtpHint(res.data.devOtp);
        },
      }
    );
  };

  const handleBack = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(ROUTES.LOGIN);
    }
  };

  const apiError = verifyOtpMutation.isError
    ? getErrorMessage(verifyOtpMutation.error)
    : resendOtpMutation.isError
      ? getErrorMessage(resendOtpMutation.error)
      : null;

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Top Bar */}
            <View style={styles.topBar}>
              <Pressable
                onPress={handleBack}
                style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
                <Ionicons name="arrow-back" size={20} color={Palette.ink} />
              </Pressable>
            </View>

            <View style={styles.content}>
              {/* Header */}
              <View style={styles.headerBlock}>
                <View style={[styles.iconBadge, Shadows.sm]}>
                  <Ionicons name="shield-checkmark-outline" size={26} color={Palette.white} />
                </View>

                <Text style={styles.title}>Verify your number</Text>
                <Text style={styles.subtitle}>
                  Enter the 6-digit code sent to{' '}
                  <Text style={styles.phoneHighlight}>{phone || 'your phone'}</Text>
                </Text>

                {devOtpHint ? (
                  <Pressable onPress={handleFillDevOtp} style={styles.devChip}>
                    <Ionicons name="sparkles" size={14} color={Palette.spruce900} />
                    <Text style={styles.devChipText}>
                      Dev OTP: {devOtpHint} (Tap to auto-fill)
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              {/* OTP Card */}
              <GradientCard style={styles.formCard}>
                <View style={styles.otpRow}>
                  {digits.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={(el) => {
                        inputRefs.current[index] = el;
                      }}
                      value={digit}
                      onChangeText={(text) => handleDigitChange(text, index)}
                      onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                      onFocus={() => setActiveIndex(index)}
                      keyboardType="number-pad"
                      maxLength={APP_CONFIG.OTP_LENGTH}
                      selectTextOnFocus
                      style={[
                        styles.otpBox,
                        activeIndex === index && styles.otpBoxActive,
                        Boolean(digit) && styles.otpBoxFilled,
                      ]}
                    />
                  ))}
                </View>

                {apiError ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={Palette.red500} />
                    <Text style={styles.errorBannerText}>{apiError}</Text>
                  </View>
                ) : null}

                <GradientButton
                  title="Verify & Continue"
                  onPress={handleVerify}
                  loading={verifyOtpMutation.isPending}
                  disabled={otpValue.length !== APP_CONFIG.OTP_LENGTH || !phone}
                  rightIcon={<Ionicons name="checkmark-done" size={18} color={Palette.white} />}
                />

                {/* Resend Row */}
                <View style={styles.resendRow}>
                  <Text style={styles.resendLabel}>Didn&apos;t receive the code?</Text>
                  {resendSeconds > 0 ? (
                    <Text style={styles.resendTimer}>Resend in {resendSeconds}s</Text>
                  ) : (
                    <Pressable onPress={handleResend} disabled={resendOtpMutation.isPending}>
                      <Text style={styles.resendLink}>
                        {resendOtpMutation.isPending ? 'Sending...' : 'Resend OTP'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </GradientCard>
            </View>

            <View style={styles.bottomSpacer} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
    justifyContent: 'space-between',
    gap: Spacing.xl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  pressed: {
    opacity: 0.75,
  },
  content: {
    gap: Spacing.xl,
  },
  headerBlock: {
    gap: Spacing.md,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: Radii.lg,
    backgroundColor: Palette.spruce900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Palette.ink,
    fontSize: FontSizes['3xl'],
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
    letterSpacing: -0.7,
  },
  subtitle: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.base,
    lineHeight: 23,
  },
  phoneHighlight: {
    color: Palette.ink,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  devChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  devChipText: {
    color: Palette.spruce900,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  formCard: {
    gap: Spacing.base,
    padding: Spacing.lg,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 54,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
    color: Palette.ink,
    fontSize: FontSizes['2xl'],
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold,
    textAlign: 'center',
  },
  otpBoxActive: {
    borderColor: Palette.spruce900,
    backgroundColor: Palette.spruce50,
  },
  otpBoxFilled: {
    borderColor: Palette.spruce700,
    backgroundColor: Palette.surface,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: Palette.dangerBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorBannerText: {
    flex: 1,
    color: Palette.red500,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 4,
  },
  resendLabel: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.sm,
  },
  resendTimer: {
    color: Palette.inkMuted,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  resendLink: {
    color: Palette.spruce900,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  bottomSpacer: {
    height: 16,
  },
});
