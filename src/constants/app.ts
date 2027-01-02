/**
 * Development defaults to local LAN IP (10.24.35.26:5000) for physical devices.
 * Production builds automatically use the live Render backend unless overridden by env vars.
 */
const DEV_HOST = 'http://10.24.35.26:5000';
const PROD_HOST = 'https://parkshare-backend-emd8.onrender.com';
const DEFAULT_HOST = __DEV__ ? DEV_HOST : PROD_HOST;

export const APP_CONFIG = {
  NAME: 'ParkShare',
  TAGLINE: 'Smart Parking, Zero Stress',
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL ?? `${DEFAULT_HOST}/api/v1`,
  WS_URL: process.env.EXPO_PUBLIC_WS_URL ?? DEFAULT_HOST,
  REQUEST_TIMEOUT_MS: 15000,
  OTP_LENGTH: 6,
  OTP_RESEND_SECONDS: 30,
  DEFAULT_CITY: 'Noida',
  DEFAULT_COORDS: { lat: 28.6279, lng: 77.3649 },
} as const;

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'parkshare_access_token',
  REFRESH_TOKEN: 'parkshare_refresh_token',
  USER_PROFILE: 'parkshare_user_profile',
  DEVICE_ID: 'parkshare_device_id',
  LANGUAGE: 'parkshare_language',
  LAST_LOGIN_PHONE: 'parkshare_last_login_phone',
  LAST_LOCATION: 'parkshare_last_location',
} as const;

export const ROLES = {
  SEEKER: 'SEEKER',
  HOST: 'HOST',
  BOTH: 'BOTH',
  SUPPORT: 'SUPPORT',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;

export const TRUST_LEVELS = {
  BASIC: 'BASIC',
  VERIFIED: 'VERIFIED',
  TRUSTED: 'TRUSTED',
  HOST_VERIFIED: 'HOST_VERIFIED',
} as const;

export const SPOT_TYPES = {
  COVERED: 'COVERED',
  OPEN: 'OPEN',
  BASEMENT: 'BASEMENT',
} as const;

export const VEHICLE_TYPES = {
  TWO_WHEELER: 'TWO_WHEELER',
  HATCHBACK: 'HATCHBACK',
  SEDAN: 'SEDAN',
  SUV: 'SUV',
} as const;

export const BOOKING_TYPES = {
  HOURLY: 'HOURLY',
  DAILY: 'DAILY',
  MONTHLY: 'MONTHLY',
} as const;

export const BOOKING_STATUS = {
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  PENDING_HOST_APPROVAL: 'PENDING_HOST_APPROVAL',
  CONFIRMED: 'CONFIRMED',
  CHECKED_IN: 'CHECKED_IN',
  CHECKED_OUT: 'CHECKED_OUT',
  COMPLETED: 'COMPLETED',
  CANCELLED_BY_SEEKER: 'CANCELLED_BY_SEEKER',
  CANCELLED_BY_HOST: 'CANCELLED_BY_HOST',
  EXPIRED: 'EXPIRED',
  DISPUTED: 'DISPUTED',
} as const;

export const SOCKET_EVENTS = {
  CONNECTED: 'connected',
  JOIN_BOOKING: 'booking:join',
  LEAVE_BOOKING: 'booking:leave',
  CHAT_SEND: 'chat:send',
  CHAT_NEW_MESSAGE: 'chat:new_message',
  CHAT_MESSAGE_ALERT: 'chat:message_alert',
  CHAT_TYPING: 'chat:typing',
  CHAT_READ: 'chat:read',
  CHAT_READ_RECEIPT: 'chat:read_receipt',
  NOTIFICATION_NEW: 'notification:new',
  BOOKING_STATUS_UPDATED: 'booking:status_updated',
} as const;

export const VALIDATION_REGEX = {
  INDIAN_PHONE: /^[6-9]\d{9}$/,
  OTP: /^\d{6}$/,
  PLATE_NO: /^[A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{4}$/i,
} as const;
