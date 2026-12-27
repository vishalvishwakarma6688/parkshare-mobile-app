import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants';
import { secureStorage, localStorageUtil } from '@/utils';
import type { AuthTokens, User } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  lastLoginPhone: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setSession: (user: User, tokens: AuthTokens) => Promise<void>;
  setTokens: (tokens: AuthTokens) => Promise<void>;
  updateUser: (partial: Partial<User>) => Promise<void>;
  clearLastLoginPhone: () => Promise<void>;
  clearSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  lastLoginPhone: null,
  isAuthenticated: false,
  isHydrated: false,

  hydrate: async () => {
    const [accessToken, refreshToken, rawUser, lastLoginPhone] = await Promise.all([
      secureStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
      secureStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
      localStorageUtil.getItem(STORAGE_KEYS.USER_PROFILE),
      localStorageUtil.getItem(STORAGE_KEYS.LAST_LOGIN_PHONE),
    ]);

    let user: User | null = null;
    if (rawUser) {
      try {
        user = JSON.parse(rawUser) as User;
      } catch {
        user = null;
      }
    }

    set({
      user,
      accessToken,
      refreshToken,
      lastLoginPhone,
      isAuthenticated: Boolean(accessToken && user),
      isHydrated: true,
    });
  },

  setSession: async (user, tokens) => {
    await Promise.all([
      secureStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken),
      secureStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken),
      localStorageUtil.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(user)),
      localStorageUtil.setItem(STORAGE_KEYS.LAST_LOGIN_PHONE, user.phone),
    ]);

    set({
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      lastLoginPhone: user.phone,
      isAuthenticated: true,
    });
  },

  setTokens: async (tokens) => {
    await Promise.all([
      secureStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken),
      secureStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken),
    ]);

    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      isAuthenticated: Boolean(get().user),
    });
  },

  updateUser: async (partial) => {
    const current = get().user;
    if (!current) return;
    const nextUser = { ...current, ...partial };
    await localStorageUtil.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(nextUser));
    set({ user: nextUser });
  },

  clearLastLoginPhone: async () => {
    await localStorageUtil.removeItem(STORAGE_KEYS.LAST_LOGIN_PHONE);
    set({ lastLoginPhone: null });
  },

  clearSession: async () => {
    await Promise.all([
      secureStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN),
      secureStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),
      localStorageUtil.removeItem(STORAGE_KEYS.USER_PROFILE),
    ]);

    // Intentionally keep lastLoginPhone so logged-out users get 1-tap OTP re-login
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },
}));
