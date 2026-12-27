import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';
import { FontSizes, FontWeights, Palette, Radii, Spacing } from '@/constants';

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
          placeholderTextColor={Palette.slate400}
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
    color: Palette.slate200,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.slate700,
    paddingHorizontal: Spacing.md,
    height: 48,
    gap: 10,
  },
  inputBoxFocused: {
    borderColor: Palette.indigo400,
  },
  inputBoxError: {
    borderColor: Palette.red500,
  },
  prefix: {
    color: Palette.slate200,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.semibold,
  },
  input: {
    flex: 1,
    color: Palette.white,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.medium,
  },
  error: {
    color: Palette.rose500,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium,
  },
});
