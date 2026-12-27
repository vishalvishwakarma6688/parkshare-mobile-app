import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
  Shadows,
  Spacing,
  VALIDATION_REGEX,
} from '@/constants';
import { useSendOtp } from '@/hooks';
import { useAppStore, useAuthStore } from '@/store';
import { formatIndianPhone, getErrorMessage, toE164Phone } from '@/utils';

export default function LoginScreen() {
  const language = useAppStore((state) => state.language);
  const setLanguage = useAppStore((state) => state.setLanguage);
  const lastLoginPhone = useAuthStore((state) => state.lastLoginPhone);
  const clearLastLoginPhone = useAuthStore((state) => state.clearLastLoginPhone);

  const [phoneDigits, setPhoneDigits] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const sendOtpMutation = useSendOtp();

  const dispatchOtp = (e164Phone: string) => {
    Keyboard.dismiss();
    sendOtpMutation.mutate(
      { phone: e164Phone, purpose: 'LOGIN' },
      {
        onSuccess: (res) => {
          router.push({
            pathname: ROUTES.VERIFY_OTP,
            params: {
              phone: res.data.phone,
              ...(res.data.devOtp ? { devOtp: res.data.devOtp } : {}),
            },
          });
        },
      }
    );
  };

  const handlePhoneChange = (text: string) => {
    const digitsOnly = text.replace(/\D/g, '').slice(0, 10);
    setPhoneDigits(digitsOnly);
    if (validationError) setValidationError(null);
  };

  const handleSendOtp = () => {
    if (!VALIDATION_REGEX.INDIAN_PHONE.test(phoneDigits)) {
      setValidationError(
        language === 'hi'
          ? 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें'
          : 'Please enter a valid 10-digit Indian mobile number'
      );
      return;
    }

    dispatchOtp(toE164Phone(phoneDigits));
  };

  const handleBack = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(ROUTES.WELCOME);
    }
  };

  const apiError = sendOtpMutation.isError ? getErrorMessage(sendOtpMutation.error) : null;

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

              {/* Language Pill */}
              <View style={styles.langPill}>
                <Pressable
                  onPress={() => setLanguage('en')}
                  style={[styles.langOption, language === 'en' && styles.langOptionActive]}>
                  <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>
                    EN
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setLanguage('hi')}
                  style={[styles.langOption, language === 'hi' && styles.langOptionActive]}>
                  <Text style={[styles.langText, language === 'hi' && styles.langTextActive]}>
                    हिंदी
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Main Card */}
            <View style={styles.content}>
              <View style={styles.headerBlock}>
                <LinearGradient colors={Gradients.brand} style={[styles.iconBadge, Shadows.glow]}>
                  <Ionicons name="phone-portrait-outline" size={28} color={Palette.white} />
                </LinearGradient>

                <Text style={styles.title}>
                  {language === 'hi' ? 'मोबाइल नंबर दर्ज करें' : 'Enter your mobile number'}
                </Text>
                <Text style={styles.subtitle}>
                  {language === 'hi'
                    ? 'हम आपको SMS या WhatsApp पर 6 अंकों का सुरक्षित OTP भेजेंगे।'
                    : 'We’ll send a 6-digit one-time verification code via SMS or WhatsApp. No password needed.'}
                </Text>
              </View>

              <GradientCard style={styles.formCard}>
                {/* 1-Tap Quick Re-Login for returning logged-out users */}
                {lastLoginPhone ? (
                  <View style={styles.quickLoginBox}>
                    <Pressable
                      onPress={() => dispatchOtp(lastLoginPhone)}
                      disabled={sendOtpMutation.isPending}
                      style={({ pressed }) => [styles.quickLoginMain, pressed && styles.pressed]}>
                      <Ionicons name="flash" size={18} color={Palette.emerald400} />
                      <View style={styles.flex}>
                        <Text style={styles.quickLoginLabel}>Quick log in with last number</Text>
                        <Text style={styles.quickLoginPhone}>
                          +91 {formatIndianPhone(lastLoginPhone)}
                        </Text>
                      </View>
                      <Ionicons name="arrow-forward" size={18} color={Palette.emerald400} />
                    </Pressable>
                    <Pressable onPress={() => clearLastLoginPhone()} style={styles.quickForgetBtn}>
                      <Ionicons name="close" size={16} color={Palette.slate400} />
                    </Pressable>
                  </View>
                ) : null}

                <AppTextInput
                  label={language === 'hi' ? 'मोबाइल नंबर' : 'Mobile Number'}
                  prefix="🇮🇳 +91"
                  placeholder="98765 43210"
                  keyboardType="phone-pad"
                  maxLength={11}
                  value={formatIndianPhone(phoneDigits)}
                  onChangeText={handlePhoneChange}
                  error={validationError}
                />

                {apiError ? (
                  <View style={styles.errorBanner}>
                    <Ionicons name="alert-circle" size={18} color={Palette.rose500} />
                    <Text style={styles.errorBannerText}>{apiError}</Text>
                  </View>
                ) : null}

                <GradientButton
                  title={language === 'hi' ? 'OTP भेजें' : 'Send OTP'}
                  onPress={handleSendOtp}
                  loading={sendOtpMutation.isPending}
                  disabled={phoneDigits.length !== 10}
                  rightIcon={<Ionicons name="arrow-forward" size={20} color={Palette.white} />}
                />
              </GradientCard>

              {/* Trust Strip */}
              <View style={styles.trustRow}>
                <Ionicons name="lock-closed" size={14} color={Palette.emerald400} />
                <Text style={styles.trustText}>
                  Protected by OTP-only login, device binding &amp; encrypted storage.
                </Text>
              </View>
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
    left: -90,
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
    justifyContent: 'space-between',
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
  langPill: {
    flexDirection: 'row',
    backgroundColor: Palette.glassWhite,
    borderWidth: 1,
    borderColor: Palette.glassBorder,
    borderRadius: Radii.full,
    padding: 3,
    gap: 2,
  },
  langOption: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.full,
  },
  langOptionActive: {
    backgroundColor: Palette.indigo600,
  },
  langText: {
    color: Palette.slate300,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
  langTextActive: {
    color: Palette.white,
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
  formCard: {
    gap: Spacing.base,
    padding: Spacing.lg,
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
  trustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  trustText: {
    color: Palette.slate400,
    fontSize: FontSizes.xs,
  },
  bottomSpacer: {
    height: 16,
  },
  quickLoginBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
    borderRadius: Radii.lg,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 8,
  },
  quickLoginMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quickLoginLabel: {
    color: Palette.emerald400,
    fontSize: 11,
    fontWeight: FontWeights.semibold,
  },
  quickLoginPhone: {
    color: Palette.white,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
    marginTop: 1,
  },
  quickForgetBtn: {
    width: 28,
    height: 28,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
