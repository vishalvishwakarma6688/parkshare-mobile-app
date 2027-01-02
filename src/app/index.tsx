import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
  FontFamilies,
} from '@/constants';

const HIGHLIGHTS = [
  {
    icon: 'shield-checkmark' as const,
    color: Palette.spruce900,
    bg: Palette.spruce50,
    border: Palette.spruceBorder,
    title: 'Verified Spots & Drivers',
    subtitle: 'KYC-checked hosts, vehicle RC verification, and masked in-app chat.',
  },
  {
    icon: 'flash' as const,
    color: Palette.teal,
    bg: '#F0FDFA',
    border: '#CCFBF1',
    title: 'Book in Under 60 Seconds',
    subtitle: 'Hourly, daily, or monthly passes near offices, metros, and malls.',
  },
  {
    icon: 'wallet' as const,
    color: Palette.spruce800,
    bg: Palette.spruce50,
    border: Palette.spruceBorder,
    title: 'Turn Empty Spots Into Income',
    subtitle: 'List your allotted parking in 3 minutes and earn automatic payouts.',
  },
];

export default function WelcomeScreen() {
  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Top Brand Row */}
          <View style={styles.brandRow}>
            <View style={[styles.logoBadge, Shadows.sm]}>
              <Text style={styles.logoLetter}>P</Text>
            </View>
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
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: item.bg, borderColor: item.border },
                  ]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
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
              rightIcon={<Ionicons name="arrow-forward" size={18} color={Palette.white} />}
            />

            <Pressable
              onPress={() => router.push(ROUTES.LOGIN)}
              style={({ pressed }) => [styles.loginLinkRow, pressed && { opacity: 0.7 }]}>
              <Text style={styles.loginLinkLabel}>Already have an account? </Text>
              <Text style={styles.loginLinkAction}>Log in</Text>
            </Pressable>

            <Text style={styles.termsText}>
              By continuing, you agree to ParkShare&apos;s Terms &amp; DPDP Privacy Policy.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.canvas,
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
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: Palette.spruce900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    color: Palette.white,
    fontSize: 22,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold
  },
  brandName: {
    color: Palette.ink,
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
    letterSpacing: -0.3,
  },
  cityTag: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  hero: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce700,
  },
  pillText: {
    color: Palette.spruce900,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  title: {
    color: Palette.ink,
    fontSize: FontSizes['4xl'],
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold,
    lineHeight: 43,
    letterSpacing: -0.9,
  },
  titleAccent: {
    color: Palette.spruce900,
  },
  subtitle: {
    color: Palette.inkSecondary,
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
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    color: Palette.ink,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  cardSubtitle: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.sm,
    lineHeight: 19,
  },
  footer: {
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  termsText: {
    color: Palette.inkMuted,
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
    color: Palette.inkSecondary,
    fontSize: FontSizes.sm,
  },
  loginLinkAction: {
    color: Palette.spruce900,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
});
