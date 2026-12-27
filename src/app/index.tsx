import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
} from '@/constants';

const HIGHLIGHTS = [
  {
    icon: 'shield-checkmark' as const,
    color: Palette.emerald400,
    title: 'Verified Spots & Drivers',
    subtitle: 'KYC-checked hosts, vehicle RC verification, and masked in-app chat.',
  },
  {
    icon: 'flash' as const,
    color: Palette.cyan400,
    title: 'Book in Under 60 Seconds',
    subtitle: 'Hourly, daily, or monthly passes near offices, metros, and malls.',
  },
  {
    icon: 'wallet' as const,
    color: Palette.indigo400,
    title: 'Turn Empty Spots Into Income',
    subtitle: 'List your allotted parking in 3 minutes and earn automatic payouts.',
  },
];

export default function WelcomeScreen() {
  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      {/* Ambient gradient glow orbs */}
      <LinearGradient colors={Gradients.softGlow} style={styles.orbTop} />
      <LinearGradient
        colors={['rgba(16, 185, 129, 0.22)', 'rgba(6, 182, 212, 0.06)', 'transparent']}
        style={styles.orbBottom}
      />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Top Brand Row */}
          <View style={styles.brandRow}>
            <LinearGradient colors={Gradients.brand} style={[styles.logoBadge, Shadows.glow]}>
              <Ionicons name="car-sport" size={26} color={Palette.white} />
            </LinearGradient>
            <View>
              <Text style={styles.brandName}>{APP_CONFIG.NAME}</Text>
              <Text style={styles.cityTag}>Verified Gated Parking Across India</Text>
            </View>
          </View>

          {/* Hero Section */}
          <View style={styles.hero}>
            <View style={styles.pill}>
              <View style={styles.liveDot} />
              <Text style={styles.pillText}>Residential Parking Marketplace</Text>
            </View>

            <Text style={styles.title}>
              Find safe parking.{'\n'}
              <Text style={styles.titleAccent}>Earn from idle spots.</Text>
            </Text>

            <Text style={styles.subtitle}>
              Trusted apartment parking spots available by the hour, day, or month — with instant
              OTP/QR gate check-in.
            </Text>
          </View>

          {/* Feature Cards */}
          <View style={styles.cardList}>
            {HIGHLIGHTS.map((item) => (
              <GradientCard key={item.title} style={styles.featureCard}>
                <View style={styles.iconCircle}>
                  <Ionicons name={item.icon} size={22} color={item.color} />
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
                </View>
              </GradientCard>
            ))}
          </View>

          {/* CTA Section */}
          <View style={styles.footer}>
            <GradientButton
              title="Get Started"
              onPress={() => router.push(ROUTES.LOGIN)}
              rightIcon={<Ionicons name="arrow-forward" size={20} color={Palette.white} />}
            />

            <Pressable
              onPress={() => router.push(ROUTES.LOGIN)}
              style={({ pressed }) => [styles.loginLinkRow, pressed && { opacity: 0.75 }]}>
              <Text style={styles.loginLinkLabel}>Already have an account? </Text>
              <Text style={styles.loginLinkAction}>Log in</Text>
            </Pressable>

            <Text style={styles.termsText}>
              By continuing, you agree to ParkShare&apos;s Terms &amp; DPDP Privacy Policy.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  orbTop: {
    position: 'absolute',
    top: -120,
    right: -100,
    width: 340,
    height: 340,
    borderRadius: Radii.full,
  },
  orbBottom: {
    position: 'absolute',
    bottom: -140,
    left: -120,
    width: 360,
    height: 360,
    borderRadius: Radii.full,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.base,
    paddingBottom: Spacing.xl,
    justifyContent: 'space-between',
    gap: Spacing.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: Palette.white,
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.extrabold,
    letterSpacing: -0.3,
  },
  cityTag: {
    color: Palette.slate400,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
  hero: {
    gap: Spacing.base,
    marginTop: Spacing.sm,
  },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Palette.glassWhite,
    borderWidth: 1,
    borderColor: Palette.glassBorder,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: Radii.full,
    backgroundColor: Palette.emerald400,
  },
  pillText: {
    color: Palette.slate200,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold,
  },
  title: {
    color: Palette.white,
    fontSize: FontSizes['4xl'],
    fontWeight: FontWeights.extrabold,
    lineHeight: 44,
    letterSpacing: -0.8,
  },
  titleAccent: {
    color: Palette.indigo400,
  },
  subtitle: {
    color: Palette.slate300,
    fontSize: FontSizes.base,
    lineHeight: 24,
  },
  cardList: {
    gap: Spacing.md,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    color: Palette.white,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.bold,
  },
  cardSubtitle: {
    color: Palette.slate400,
    fontSize: FontSizes.sm,
    lineHeight: 19,
  },
  footer: {
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  termsText: {
    color: Palette.slate400,
    fontSize: FontSizes.xs,
    textAlign: 'center',
    lineHeight: 18,
  },
  loginLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  loginLinkLabel: {
    color: Palette.slate300,
    fontSize: FontSizes.sm,
  },
  loginLinkAction: {
    color: Palette.indigo400,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold,
  },
});
