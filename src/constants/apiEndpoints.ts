/**
 * Single source of truth for all ParkShare backend REST endpoints.
 */
export const API_ENDPOINTS = {
  HEALTH: '/health',

  AUTH: {
    SEND_OTP: '/auth/send-otp',
    VERIFY_OTP: '/auth/verify-otp',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    CHANGE_PHONE: '/auth/change-phone',
  },

  ME: {
    PROFILE: '/me',
    VEHICLES: '/me/vehicles',
    VEHICLE_BY_ID: (id: string) => `/me/vehicles/${id}`,
    KYC: '/me/kyc',
    DEVICES: '/me/devices',
    DEVICE_BY_ID: (deviceId: string) => `/me/devices/${deviceId}`,
    BLOCKS: '/me/blocks',
    BLOCK_BY_ID: (id: string) => `/me/blocks/${id}`,
  },

  SPOTS: {
    BASE: '/spots',
    SEARCH: '/spots/search',
    SUGGESTED_PRICE: '/spots/suggested-price',
    HEATMAP: '/spots/heatmap',
    HOST_MINE: '/spots/host/mine',
    HOST_DASHBOARD: '/spots/host/dashboard',
    HOST_ANALYTICS: '/spots/host/analytics',
    BY_ID: (id: string) => `/spots/${id}`,
    REVIEWS: (id: string) => `/spots/${id}/reviews`,
    CALENDAR: (id: string) => `/spots/${id}/calendar`,
    AVAILABILITY: (id: string) => `/spots/${id}/availability`,
    BLACKOUTS: (id: string) => `/spots/${id}/blackouts`,
  },

  BOOKINGS: {
    BASE: '/bookings',
    QUOTE: '/bookings/quote',
    VERIFY_QR: '/bookings/verify-qr',
    BY_ID: (id: string) => `/bookings/${id}`,
    ACCEPT: (id: string) => `/bookings/${id}/accept`,
    DECLINE: (id: string) => `/bookings/${id}/decline`,
    CANCEL: (id: string) => `/bookings/${id}/cancel`,
    CHECK_IN_PASS: (id: string) => `/bookings/${id}/check-in-pass`,
    CHECK_IN: (id: string) => `/bookings/${id}/check-in`,
    CHECK_OUT: (id: string) => `/bookings/${id}/check-out`,
    CONFIRM_CHECKOUT: (id: string) => `/bookings/${id}/confirm-checkout`,
    EXTEND: (id: string) => `/bookings/${id}/extend`,
    SOS: (id: string) => `/bookings/${id}/sos`,
    INVOICE: (id: string) => `/bookings/${id}/invoice`,
    EV_SESSION: (id: string) => `/bookings/${id}/ev-session`,
    INSURANCE_CLAIM: (id: string) => `/bookings/${id}/insurance-claim`,
    REVIEW: (id: string) => `/bookings/${id}/review`,
    MESSAGES: (id: string) => `/bookings/${id}/messages`,
    MESSAGES_UNREAD: (id: string) => `/bookings/${id}/messages/unread`,
    MESSAGES_READ: (id: string) => `/bookings/${id}/messages/read`,
    DISPUTE: (id: string) => `/bookings/${id}/dispute`,
  },

  REVIEWS: {
    FLAG: (id: string) => `/reviews/${id}/flag`,
  },

  PAYMENTS: {
    CREATE_ORDER: '/payments/create-order',
    WEBHOOK: '/payments/webhook',
    WALLET: '/wallet',
    PAYOUTS: '/payouts',
  },

  NOTIFICATIONS: {
    BASE: '/notifications',
    READ_ALL: '/notifications/read-all',
    MARK_READ: (id: string) => `/notifications/${id}/read`,
  },

  UPLOADS: {
    SINGLE: '/uploads/single',
    MULTIPLE: '/uploads/multiple',
  },

  PASSES: {
    BASE: '/passes',
    MINE: '/passes/mine',
    BY_ID: (id: string) => `/passes/${id}`,
    CANCEL: (id: string) => `/passes/${id}/cancel`,
  },

  WAITLIST: {
    BASE: '/waitlist',
    MINE: '/waitlist/mine',
    BY_ID: (id: string) => `/waitlist/${id}`,
  },

  REFERRALS: {
    ME: '/referrals/me',
    APPLY: '/referrals/apply',
    HOST_BADGES: (hostId: string) => `/referrals/badges/${hostId}`,
  },

  COUPONS: {
    ACTIVE: '/coupons/active',
    VALIDATE: '/coupons/validate',
  },

  POINTS: {
    ME: '/points/me',
  },

  SUPPORT: {
    TICKETS: '/support/tickets',
    MINE: '/support/tickets/mine',
    BY_ID: (id: string) => `/support/tickets/${id}`,
  },

  DISPUTES: {
    MINE: '/disputes/mine',
  },

  CONTENT: {
    CONFIG: '/content/config',
    FAQ: '/content/faq',
    POLICIES: '/content/policies',
  },

  SOCIETIES: {
    BASE: '/societies',
    DASHBOARD: (id: string) => `/societies/${id}/dashboard`,
  },
} as const;
