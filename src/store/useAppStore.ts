import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { STORAGE_KEYS } from '@/constants';
import type { SpotType, VehicleType } from '@/types';

export interface SpotSearchFilters {
  radius: number;
  type?: SpotType;
  vehicleSize?: VehicleType;
  hasEv?: boolean;
  maxHourlyPrice?: number;
}

export interface UserLocationCoords {
  lat: number;
  lng: number;
  label: string;
}

interface AppState {
  activeMode: 'SEEKER' | 'HOST';
  language: 'en' | 'hi';
  userLocation: UserLocationCoords | null;
  locationHydrated: boolean;
  searchFilters: SpotSearchFilters;
  setActiveMode: (mode: 'SEEKER' | 'HOST') => void;
  setLanguage: (lang: 'en' | 'hi') => void;
  setUserLocation: (location: UserLocationCoords | null) => void;
  hydrateLocation: () => Promise<void>;
  setSearchFilters: (filters: Partial<SpotSearchFilters>) => void;
  resetSearchFilters: () => void;
}

const DEFAULT_FILTERS: SpotSearchFilters = {
  radius: 5,
};

export const useAppStore = create<AppState>((set) => ({
  activeMode: 'SEEKER',
  language: 'en',
  userLocation: null,
  locationHydrated: false,
  searchFilters: DEFAULT_FILTERS,

  setActiveMode: (mode) => set({ activeMode: mode }),
  setLanguage: (language) => set({ language }),
  setUserLocation: (userLocation) => {
    set({ userLocation, locationHydrated: true });
    if (userLocation) {
      AsyncStorage.setItem(STORAGE_KEYS.LAST_LOCATION, JSON.stringify(userLocation)).catch(
        () => undefined
      );
    } else {
      AsyncStorage.removeItem(STORAGE_KEYS.LAST_LOCATION).catch(() => undefined);
    }
  },
  hydrateLocation: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.LAST_LOCATION);
      if (raw) {
        const parsed = JSON.parse(raw) as UserLocationCoords;
        if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && parsed.label) {
          set({ userLocation: parsed, locationHydrated: true });
          return;
        }
      }
    } catch {
      // ignore corrupted cache
    }
    set({ locationHydrated: true });
  },
  setSearchFilters: (partial) =>
    set((state) => ({ searchFilters: { ...state.searchFilters, ...partial } })),
  resetSearchFilters: () => set({ searchFilters: DEFAULT_FILTERS }),
}));
