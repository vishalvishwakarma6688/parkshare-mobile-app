import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
  Gradients,
  Palette,
  Radii,
  ROUTES,
  Shadows,
  Spacing,
  STORAGE_KEYS,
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

    // Handle paste of full OTP code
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
          // Returning users with a completed profile skip straight to Home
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
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <LinearGradient colors={Gradients.softGlow} style={styles.orbTop} />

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
                <Ionicons name="arrow-back" size={20} color={Palette.white} />
              </Pressable>
            </View>

            <View style={styles.content}>
              {/* Header */}
              <View style={styles.headerBlock}>
                <LinearGradient colors={Gradients.brand} style={[styles.iconBadge, Shadows.glow]}>
                  <Ionicons name="shield-checkmark-outline" size={28} color={Palette.white} />
                </LinearGradient>

                <Text style={styles.title}>Verify your number</Text>
                <Text style={styles.subtitle}>
                  Enter the 6-digit code sent to{' '}
                  <Text style={styles.phoneHighlight}>{phone || 'your phone'}</Text>
                </Text>

                {devOtpHint ? (
                  <Pressable onPress={handleFillDevOtp} style={styles.devChip}>
                    <Ionicons name="sparkles" size={14} color={Palette.cyan400} />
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
                    <Ionicons name="alert-circle" size={18} color={Palette.rose500} />
                    <Text style={styles.errorBannerText}>{apiError}</Text>
                  </View>
                ) : null}

                <GradientButton
                  title="Verify & Continue"
                  onPress={handleVerify}
                  loading={verifyOtpMutation.isPending}
                  disabled={otpValue.length !== APP_CONFIG.OTP_LENGTH || !phone}
                  rightIcon={<Ionicons name="checkmark-done" size={20} color={Palette.white} />}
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
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  flex: {
    flex: 1,
  },
  orbTop: {
    position: 'absolute',
    top: -120,
    right: -100,
    width: 320,
    height: 320,
    borderRadius: Radii.full,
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
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Palette.glassWhite,
    borderWidth: 1,
    borderColor: Palette.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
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
    width: 56,
    height: 56,
    borderRadius: Radii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Palette.white,
    fontSize: FontSizes['3xl'],
    fontWeight: FontWeights.extrabold,
    letterSpacing: -0.6,
  },
  subtitle: {
    color: Palette.slate300,
    fontSize: FontSizes.base,
    lineHeight: 23,
  },
  phoneHighlight: {
    color: Palette.white,
    fontWeight: FontWeights.bold,
  },
  devChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(6, 182, 212, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.35)',
  },
  devChipText: {
    color: Palette.cyan400,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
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
    height: 56,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Palette.slate700,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    color: Palette.white,
    fontSize: FontSizes['2xl'],
    fontWeight: FontWeights.bold,
    textAlign: 'center',
  },
  otpBoxActive: {
    borderColor: Palette.indigo400,
    backgroundColor: 'rgba(79, 70, 229, 0.14)',
  },
  otpBoxFilled: {
    borderColor: Palette.emerald400,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(244, 63, 94, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorBannerText: {
    flex: 1,
    color: Palette.rose500,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  successTitle: {
    color: Palette.emerald400,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  },
  successSubtitle: {
    color: Palette.slate200,
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 4,
  },
  resendLabel: {
    color: Palette.slate400,
    fontSize: FontSizes.sm,
  },
  resendTimer: {
    color: Palette.slate300,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  resendLink: {
    color: Palette.indigo400,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  },
  bottomSpacer: {
    height: 16,
  },
});
