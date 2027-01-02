import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { FontSizes, FontWeights, Palette, Radii, Spacing, FontFamilies } from '@/constants';

interface AppTextInputProps extends TextInputProps {
  label?: string;
  prefix?: string;
  error?: string | null;
  leftIcon?: React.ReactNode;
}

export function AppTextInput({
  label,
  prefix,
  error,
  leftIcon,
  style,
  ...rest
}: AppTextInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.inputBox,
          focused && styles.inputBoxFocused,
          Boolean(error) && styles.inputBoxError,
        ]}>
        {leftIcon}
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          placeholderTextColor={Palette.inkMuted}
          style={[styles.input, style]}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...rest}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    paddingHorizontal: Spacing.md,
    height: 46,
    gap: 10,
  },
  inputBoxFocused: {
    borderColor: Palette.spruce900,
  },
  inputBoxError: {
    borderColor: Palette.red500,
  },
  prefix: {
    color: Palette.ink,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  input: {
    flex: 1,
    color: Palette.ink,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  error: {
    color: Palette.red500,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
});
