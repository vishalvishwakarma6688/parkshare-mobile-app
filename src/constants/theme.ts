import '@/global.css';
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * ParkShare Design System — Urban Slate & Forest Spruce
 * Matches admin-web and web for a unified, non-generic visual identity.
 */
export const Palette = {
  // Forest Spruce Brand
  spruce950: '#0B2E1A',
  spruce900: '#14532D',
  spruce800: '#166534',
  spruce700: '#15803D',
  spruce500: '#22C55E',
  spruce100: '#DCFCE7',
  spruce50: '#ECFDF3',
  spruceBorder: '#BBF7D0',

  // Obsidian Pine (for signature high-contrast cards like Gate Pass / Wallet)
  rail: '#111514',
  railSurface: '#1A201E',
  railBorder: '#2A3330',
  railMuted: '#8B9691',

  // Off-white Warm Stone Neutrals
  canvas: '#F5F4F0',
  surface: '#FFFFFF',
  surfaceSubtle: '#FAF9F6',
  surfaceMuted: '#EFECE6',
  border: '#E5E3DC',
  borderStrong: '#D2CFC6',

  // Ink Typography
  ink: '#141615',
  inkSecondary: '#4B524E',
  inkMuted: '#78807B',

  // Semantic Accents
  teal: '#0F766E',
  emerald400: '#4ADE80',
  emerald500: '#15803D',
  emerald600: '#14532D',
  amber400: '#F59E0B',
  amber500: '#B45309',
  amberSoft: '#FEF3C7',
  amberBorder: '#FDE68A',
  rose500: '#DC2626',
  red500: '#B91C1C',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
  info: '#1D4ED8',
  infoSoft: '#EFF6FF',
  infoBorder: '#BFDBFE',

  // Compatibility aliases (mapped to Spruce / Warm Stone so zero purple/indigo leaks)
  indigo50: '#ECFDF3',
  indigo100: '#DCFCE7',
  indigo400: '#15803D',
  indigo500: '#14532D',
  indigo600: '#14532D',
  indigo700: '#0F3D22',
  indigo900: '#111514',
  indigo950: '#111514',
  violet500: '#0F766E',
  violet600: '#166534',
  cyan400: '#0D9488',
  cyan500: '#0F766E',

  // Base Neutrals (light-first)
  white: '#FFFFFF',
  slate50: '#F5F4F0',
  slate100: '#EFECE6',
  slate200: '#E5E3DC',
  slate300: '#D2CFC6',
  slate400: '#78807B',
  slate500: '#4B524E',
  slate600: '#4B524E',
  slate700: '#D2CFC6',
  slate800: '#E5E3DC',
  slate900: '#141615',
  midnight: '#F5F4F0',
  glassWhite: 'rgba(20, 83, 45, 0.08)',
  glassBorder: '#E5E3DC',
  glassDark: 'rgba(17, 21, 20, 0.06)',
} as const;

/**
 * Restrained, editorial gradients (no neon purple/indigo glow).
 */
export const Gradients = {
  brand: [Palette.spruce900, Palette.spruce800] as const,
  hero: [Palette.canvas, Palette.canvas] as const,
  emerald: [Palette.spruce800, Palette.spruce900] as const,
  tealSpruce: [Palette.teal, Palette.spruce900] as const,
  cyanIndigo: [Palette.teal, Palette.spruce900] as const,
  cardDark: [Palette.surface, Palette.surface] as const,
  cardRail: [Palette.rail, Palette.railSurface] as const,
  cardLight: [Palette.surface, Palette.surfaceSubtle] as const,
  amber: ['#D97706', '#B45309'] as const,
  danger: ['#DC2626', '#B91C1C'] as const,
  softGlow: ['rgba(20, 83, 45, 0.08)', 'transparent'] as const,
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
 * Light/Dark theme map.
 */
export const Colors = {
  light: {
    text: Palette.ink,
    background: Palette.canvas,
    surface: Palette.surface,
    backgroundElement: Palette.surfaceMuted,
    backgroundSelected: Palette.spruce50,
    textSecondary: Palette.inkSecondary,
    border: Palette.border,
    primary: Palette.spruce900,
    accent: Palette.spruce700,
    danger: Palette.red500,
    warning: Palette.amber500,
  },
  dark: {
    text: '#E8ECEA',
    background: '#0E1211',
    surface: '#141918',
    backgroundElement: '#1A201E',
    backgroundSelected: 'rgba(34, 197, 94, 0.14)',
    textSecondary: '#B5BEB9',
    border: '#26302D',
    primary: '#4ADE80',
    accent: '#22C55E',
    danger: '#F87171',
    warning: '#FBBF24',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const FontFamilies = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
  monoSemibold: 'IBMPlexMono_600SemiBold',
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: FontFamilies.regular,
    serif: 'ui-serif',
    rounded: FontFamilies.medium,
    mono: FontFamilies.mono,
  },
  default: {
    sans: FontFamilies.regular,
    serif: 'serif',
    rounded: FontFamilies.medium,
    mono: FontFamilies.mono,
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
  md: 10,
  lg: 12,
  xl: 16,
  '2xl': 20,
  full: 9999,
} as const;

export const Shadows: Record<'sm' | 'md' | 'lg' | 'glow', ViewStyle> = {
  sm: {
    shadowColor: '#111514',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  md: {
    shadowColor: '#111514',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 2,
  },
  lg: {
    shadowColor: '#111514',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  glow: {
    shadowColor: Palette.spruce900,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 3,
  },
};

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
