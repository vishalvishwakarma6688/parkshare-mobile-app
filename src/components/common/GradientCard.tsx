import { LinearGradient } from 'expo-linear-gradient';
import React, { type ReactNode } from 'react';
import { StyleSheet, type ViewStyle } from 'react-native';
import { Gradients, Palette, Radii, Spacing } from '@/constants';

interface GradientCardProps {
  children: ReactNode;
  colors?: readonly [string, string, ...string[]];
  style?: ViewStyle;
}

export function GradientCard({
  children,
  colors = Gradients.cardDark,
  style,
}: GradientCardProps) {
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

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Palette.glassBorder,
  },
});
