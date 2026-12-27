import { create } from 'zustand';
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
  searchFilters: SpotSearchFilters;
  setActiveMode: (mode: 'SEEKER' | 'HOST') => void;
  setLanguage: (lang: 'en' | 'hi') => void;
  setUserLocation: (location: UserLocationCoords | null) => void;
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
  searchFilters: DEFAULT_FILTERS,

  setActiveMode: (mode) => set({ activeMode: mode }),
  setLanguage: (language) => set({ language }),
  setUserLocation: (userLocation) => set({ userLocation }),
  setSearchFilters: (partial) =>
    set((state) => ({ searchFilters: { ...state.searchFilters, ...partial } })),
  resetSearchFilters: () => set({ searchFilters: DEFAULT_FILTERS }),
}));
