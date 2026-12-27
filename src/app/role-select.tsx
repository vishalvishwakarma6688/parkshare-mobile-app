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
  ROLES,
  ROUTES,
  Spacing,
} from '@/constants';
import { useApplyReferral, useUpdateProfile } from '@/hooks';
import { useAppStore, useAuthStore } from '@/store';
import { getErrorMessage } from '@/utils';

type SelectableRole = 'SEEKER' | 'HOST' | 'BOTH';

const ROLE_OPTIONS: Array<{
  value: SelectableRole;
  title: string;
  subtitle: string;
  badge?: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
}> = [
  {
    value: ROLES.SEEKER,
    title: 'Find Parking',
    subtitle: 'Search, compare & book safe spots by the hour, day, or month.',
    icon: 'search',
    accent: Palette.cyan400,
  },
  {
    value: ROLES.HOST,
    title: 'List My Spot',
    subtitle: 'Earn passive income from your empty allotted parking space.',
    icon: 'home-outline',
    accent: Palette.emerald400,
  },
  {
    value: ROLES.BOTH,
    title: 'Both (Host & Seeker)',
    subtitle: 'Switch seamlessly between booking spots and earning from yours.',
    badge: 'Recommended',
    icon: 'swap-horizontal',
    accent: Palette.indigo400,
  },
];

export default function RoleSelectScreen() {
  const user = useAuthStore((state) => state.user);
  const setActiveMode = useAppStore((state) => state.setActiveMode);

  const [selectedRole, setSelectedRole] = useState<SelectableRole>(
    user?.role === 'HOST' || user?.role === 'SEEKER' || user?.role === 'BOTH'
      ? user.role
      : ROLES.BOTH
  );
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [referralCode, setReferralCode] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  const updateProfileMutation = useUpdateProfile();
  const applyReferralMutation = useApplyReferral();

  const handleSave = () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    let valid = true;

    if (trimmedName.length < 2) {
      setNameError('Please enter your full name (min 2 characters)');
      valid = false;
    } else {
      setNameError(null);
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address');
      valid = false;
    } else {
      setEmailError(null);
    }

    if (!valid) return;
    Keyboard.dismiss();

    updateProfileMutation.mutate(
      {
        name: trimmedName,
        role: selectedRole,
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
      },
      {
        onSuccess: async () => {
          setActiveMode(selectedRole === ROLES.HOST ? 'HOST' : 'SEEKER');

          const code = referralCode.trim().toUpperCase();
          if (code.length >= 4) {
            try {
              await applyReferralMutation.mutateAsync(code);
            } catch {
              // Referral failure should not block onboarding completion
            }
          }

          router.replace(ROUTES.HOME);
        },
      }
    );
  };

  const apiError = updateProfileMutation.isError
    ? getErrorMessage(updateProfileMutation.error)
    : applyReferralMutation.isError
      ? getErrorMessage(applyReferralMutation.error)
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
                onPress={() => {
                  Keyboard.dismiss();
                  if (router.canGoBack()) router.back();
                  else router.replace(ROUTES.LOGIN);
                }}
                style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
                <Ionicons name="arrow-back" size={20} color={Palette.white} />
              </Pressable>

              <View style={styles.stepPill}>
                <Text style={styles.stepPillText}>Account Setup</Text>
              </View>
            </View>

            {/* Header */}
            <View style={styles.headerBlock}>
              <Text style={styles.title}>How will you use ParkShare?</Text>
              <Text style={styles.subtitle}>
                Pick your primary role and complete your basic profile. You can always switch later.
              </Text>
            </View>

            {/* Role Options */}
            <View style={styles.roleList}>
              {ROLE_OPTIONS.map((option) => {
                const isSelected = selectedRole === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      setSelectedRole(option.value);
                    }}
                    style={({ pressed }) => [pressed && styles.pressed]}>
                    <LinearGradient
                      colors={
                        isSelected
                          ? ['#312E81', '#1E1B4B']
                          : Gradients.cardDark
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[
                        styles.roleCard,
                        isSelected && styles.roleCardSelected,
                      ]}>
                      <View
                        style={[
                          styles.roleIconBox,
                          isSelected && { backgroundColor: 'rgba(129, 140, 248, 0.22)' },
                        ]}>
                        <Ionicons name={option.icon} size={22} color={option.accent} />
                      </View>
                      <View style={styles.roleText}>
                        <View style={styles.roleTitleRow}>
                          <Text style={styles.roleTitle}>{option.title}</Text>
                          {option.badge ? (
                            <View style={styles.badge}>
                              <Text style={styles.badgeText}>{option.badge}</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.roleSubtitle}>{option.subtitle}</Text>
                      </View>
                      <View style={[styles.radioOuter, isSelected && styles.radioOuterSelected]}>
                        {isSelected ? (
                          <Ionicons name="checkmark" size={14} color={Palette.white} />
                        ) : null}
                      </View>
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </View>

            {/* Profile Form Card */}
            <GradientCard style={styles.formCard}>
              <AppTextInput
                label="Full Name *"
                placeholder="e.g. Rahul Verma"
                leftIcon={<Ionicons name="person-outline" size={18} color={Palette.slate400} />}
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (nameError) setNameError(null);
                }}
                error={nameError}
              />

              <AppTextInput
                label="Email Address (Optional)"
                placeholder="rahul@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                leftIcon={<Ionicons name="mail-outline" size={18} color={Palette.slate400} />}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (emailError) setEmailError(null);
                }}
                error={emailError}
              />

              <AppTextInput
                label="Referral Code (Optional)"
                placeholder="e.g. PKR-AB12CD"
                autoCapitalize="characters"
                leftIcon={<Ionicons name="gift-outline" size={18} color={Palette.amber400} />}
                value={referralCode}
                onChangeText={setReferralCode}
              />

              {apiError ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color={Palette.rose500} />
                  <Text style={styles.errorBannerText}>{apiError}</Text>
                </View>
              ) : null}

              <GradientButton
                title="Save & Continue"
                onPress={handleSave}
                loading={updateProfileMutation.isPending || applyReferralMutation.isPending}
                rightIcon={<Ionicons name="arrow-forward" size={20} color={Palette.white} />}
              />
            </GradientCard>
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
    left: -100,
    width: 340,
    height: 340,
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
    gap: Spacing.lg,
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
    opacity: 0.85,
  },
  stepPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Palette.glassWhite,
    borderWidth: 1,
    borderColor: Palette.glassBorder,
  },
  stepPillText: {
    color: Palette.indigo400,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold,
  },
  headerBlock: {
    gap: 8,
  },
  title: {
    color: Palette.white,
    fontSize: FontSizes['2xl'],
    fontWeight: FontWeights.extrabold,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: Palette.slate300,
    fontSize: FontSizes.sm,
    lineHeight: 21,
  },
  roleList: {
    gap: Spacing.md,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: Spacing.base,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: Palette.glassBorder,
    overflow: 'hidden',
  },
  roleCardSelected: {
    borderColor: Palette.indigo400,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: Radii.full,
    borderWidth: 2,
    borderColor: Palette.slate500,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioOuterSelected: {
    borderColor: Palette.emerald500,
    backgroundColor: Palette.emerald500,
  },
  roleIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleText: {
    flex: 1,
    gap: 3,
  },
  roleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  roleTitle: {
    color: Palette.white,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.bold,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(99, 102, 241, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(129, 140, 248, 0.45)',
  },
  badgeText: {
    color: Palette.indigo100,
    fontSize: 10,
    fontWeight: FontWeights.bold,
  },
  roleSubtitle: {
    color: Palette.slate400,
    fontSize: FontSizes.xs,
    lineHeight: 17,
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
});
