import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { kvStorage } from '@/core/storage/kv';
import type { ThemeName } from '@/shared/theme';

export type ThemePreference = ThemeName | 'system';

type PreferencesState = {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  reset: () => void;
};

const initialState = { theme: 'system' as ThemePreference };

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...initialState,
      setTheme: (theme) => set({ theme }),
      reset: () => set(initialState),
    }),
    {
      name: 'preferences',
      storage: createJSONStorage(() => kvStorage),
      partialize: ({ theme }) => ({ theme }),
      version: 1,
    },
  ),
);
