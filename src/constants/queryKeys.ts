/**
 * Single source of truth for all TanStack React Query cache keys.
 */
export const QUERY_KEYS = {
  AUTH: {
    ALL: ['auth'] as const,
  },
  ME: {
    PROFILE: ['me', 'profile'] as const,
    VEHICLES: ['me', 'vehicles'] as const,
    KYC: ['me', 'kyc'] as const,
    DEVICES: ['me', 'devices'] as const,
    BLOCKS: ['me', 'blocks'] as const,
  },
  SPOTS: {
    ALL: ['spots'] as const,
    SEARCH: (params: Record<string, unknown>) => ['spots', 'search', params] as const,
    SUGGESTED_PRICE: (params: Record<string, unknown>) => ['spots', 'suggested-price', params] as const,
    HEATMAP: (params: Record<string, unknown>) => ['spots', 'heatmap', params] as const,
    DETAIL: (id: string) => ['spots', 'detail', id] as const,
    REVIEWS: (id: string) => ['spots', 'reviews', id] as const,
    CALENDAR: (id: string, range?: Record<string, unknown>) => ['spots', 'calendar', id, range ?? {}] as const,
    HOST_MINE: ['spots', 'host', 'mine'] as const,
    HOST_DASHBOARD: ['spots', 'host', 'dashboard'] as const,
    HOST_ANALYTICS: ['spots', 'host', 'analytics'] as const,
  },
  BOOKINGS: {
    ALL: ['bookings'] as const,
    LIST: (as: 'seeker' | 'host', status?: string) => ['bookings', 'list', { as, status: status ?? 'ALL' }] as const,
    DETAIL: (id: string) => ['bookings', 'detail', id] as const,
    CHECK_IN_PASS: (id: string) => ['bookings', 'check-in-pass', id] as const,
    INVOICE: (id: string) => ['bookings', 'invoice', id] as const,
    MESSAGES: (id: string) => ['bookings', 'messages', id] as const,
    MESSAGES_UNREAD: (id: string) => ['bookings', 'messages', 'unread', id] as const,
  },
  PAYMENTS: {
    WALLET: ['payments', 'wallet'] as const,
  },
  NOTIFICATIONS: {
    ALL: ['notifications'] as const,
    LIST: (unreadOnly?: boolean) => ['notifications', 'list', { unreadOnly: Boolean(unreadOnly) }] as const,
  },
  PASSES: {
    MINE: ['passes', 'mine'] as const,
    DETAIL: (id: string) => ['passes', 'detail', id] as const,
  },
  WAITLIST: {
    MINE: ['waitlist', 'mine'] as const,
  },
  REFERRALS: {
    ME: ['referrals', 'me'] as const,
    BADGES: (hostId: string) => ['referrals', 'badges', hostId] as const,
  },
  COUPONS: {
    ACTIVE: ['coupons', 'active'] as const,
  },
  POINTS: {
    ME: ['points', 'me'] as const,
  },
  SUPPORT: {
    TICKETS: ['support', 'tickets'] as const,
    DETAIL: (id: string) => ['support', 'tickets', id] as const,
  },
  DISPUTES: {
    MINE: ['disputes', 'mine'] as const,
  },
  CONTENT: {
    CONFIG: ['content', 'config'] as const,
    FAQ: ['content', 'faq'] as const,
    POLICIES: ['content', 'policies'] as const,
  },
} as const;
