import { LinearGradient } from 'expo-linear-gradient';
import React, { type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Palette, Radii, Shadows, Spacing } from '@/constants';

interface GradientCardProps {
  children: ReactNode;
  colors?: readonly [string, string, ...string[]];
  style?: ViewStyle;
}

/**
 * Clean, flat-editorial card surface matching admin-web & web.
 * Renders a crisp bordered off-white/white card by default, or uses LinearGradient only when custom colors are passed.
 */
export function GradientCard({ children, colors, style }: GradientCardProps) {
  if (colors) {
    return (
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, style]}>
        {children}
      </LinearGradient>
    );
  }

  return <View style={[styles.card, styles.lightCard, Shadows.sm, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.lg,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  lightCard: {
    backgroundColor: Palette.surface,
  },
});
