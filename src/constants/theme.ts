import '@/global.css';
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Modern ParkShare color palette & CSS design tokens.
 */
export const Palette = {
  // Brand
  indigo50: '#EEF2FF',
  indigo100: '#E0E7FF',
  indigo400: '#818CF8',
  indigo500: '#6366F1',
  indigo600: '#4F46E5',
  indigo700: '#4338CA',
  indigo900: '#312E81',
  indigo950: '#1E1B4B',

  violet500: '#8B5CF6',
  violet600: '#7C3AED',

  // Semantic Accents
  emerald400: '#34D399',
  emerald500: '#10B981',
  emerald600: '#059669',
  cyan400: '#22D3EE',
  cyan500: '#06B6D4',
  amber400: '#FBBF24',
  amber500: '#F59E0B',
  rose500: '#F43F5E',
  red500: '#EF4444',

  // Neutrals
  white: '#FFFFFF',
  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',
  slate600: '#475569',
  slate700: '#334155',
  slate800: '#1E293B',
  slate900: '#0F172A',
  midnight: '#090D16',
  glassWhite: 'rgba(255, 255, 255, 0.12)',
  glassBorder: 'rgba(255, 255, 255, 0.18)',
  glassDark: 'rgba(15, 23, 42, 0.55)',
} as const;

/**
 * Named linear gradients for expo-linear-gradient.
 */
export const Gradients = {
  brand: [Palette.indigo500, Palette.indigo600, Palette.violet600] as const,
  hero: [Palette.midnight, Palette.indigo950, Palette.indigo900] as const,
  emerald: [Palette.emerald400, Palette.emerald600] as const,
  cyanIndigo: [Palette.cyan500, Palette.indigo600] as const,
  cardDark: ['rgba(30, 41, 59, 0.92)', 'rgba(15, 23, 42, 0.96)'] as const,
  cardLight: [Palette.white, Palette.indigo50] as const,
  amber: [Palette.amber400, Palette.amber500] as const,
  danger: [Palette.rose500, Palette.red500] as const,
  softGlow: ['rgba(99, 102, 241, 0.25)', 'rgba(124, 58, 237, 0.08)', 'transparent'] as const,
} as const;

/**
 * Mirrored CSS variable tokens for programmatic use alongside src/global.css.
 */
export const CssVariables = {
  primary: 'var(--ps-primary)',
  primaryDark: 'var(--ps-primary-dark)',
  primaryLight: 'var(--ps-primary-light)',
  secondary: 'var(--ps-secondary)',
  accent: 'var(--ps-accent)',
  cyan: 'var(--ps-cyan)',
  warning: 'var(--ps-warning)',
  danger: 'var(--ps-danger)',
  gradientBrand: 'var(--ps-gradient-brand)',
  gradientHero: 'var(--ps-gradient-hero)',
  gradientEmerald: 'var(--ps-gradient-emerald)',
} as const;

/**
 * Light/Dark theme map (kept compatible with existing Expo template hooks).
 */
export const Colors = {
  light: {
    text: Palette.slate900,
    background: Palette.slate50,
    surface: Palette.white,
    backgroundElement: Palette.slate100,
    backgroundSelected: Palette.indigo100,
    textSecondary: Palette.slate500,
    border: Palette.slate200,
    primary: Palette.indigo600,
    accent: Palette.emerald500,
    danger: Palette.red500,
    warning: Palette.amber500,
  },
  dark: {
    text: Palette.slate50,
    background: Palette.midnight,
    surface: '#111827',
    backgroundElement: Palette.slate800,
    backgroundSelected: Palette.indigo900,
    textSecondary: Palette.slate400,
    border: Palette.slate700,
    primary: Palette.indigo400,
    accent: Palette.emerald400,
    danger: Palette.rose500,
    warning: Palette.amber400,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const FontSizes = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
} as const;

export const FontWeights: Record<string, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
};

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  full: 9999,
} as const;

export const Shadows: Record<'sm' | 'md' | 'lg' | 'glow', ViewStyle> = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 10,
  },
  glow: {
    shadowColor: Palette.indigo500,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 10,
  },
};

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
