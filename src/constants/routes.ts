/**
 * Centralized Expo Router screen paths.
 */
export const ROUTES = {
  WELCOME: '/',
  LOGIN: '/login',
  VERIFY_OTP: '/verify-otp',
  ROLE_SELECT: '/role-select',
  HOME: '/home',
  SEARCH: '/search',
  ADD_SPOT: '/add-spot',
  KYC_VEHICLES: '/kyc-vehicles',
  BOOKINGS: '/bookings',
  WALLET: '/wallet',
  PASSES_ALERTS: '/passes-alerts',
  NOTIFICATIONS: '/notifications',
  PROFILE: '/profile',
  SECURITY: '/security',
  SPOT_DETAIL: (id: string) => `/spot/${id}` as const,
  HOST_SPOT: (id: string) => `/host-spot/${id}` as const,
  HOST_ANALYTICS: '/host-analytics',
  BOOKING_DETAIL: (id: string) => `/booking/${id}` as const,
  CHAT: (bookingId: string) => `/chat/${bookingId}` as const,
} as const;
