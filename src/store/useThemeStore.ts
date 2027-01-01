import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeId = 'vivid' | 'warm';

export const THEMES: { id: ThemeId; label: string; short: string; swatch: string }[] = [
  { id: 'vivid', label: 'Terang Berwarna', short: 'Terang', swatch: 'linear-gradient(135deg,#6366F1,#14B8A6)' },
  { id: 'warm', label: 'Krem Hangat', short: 'Krem', swatch: 'linear-gradient(135deg,#F59E0B,#B45309)' },
];

interface ThemeState {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'vivid',
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'skd-sprint-420:theme:v1',
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state && state.theme !== 'vivid' && state.theme !== 'warm') {
          state.setTheme('vivid');
        }
      },
    },
  ),
);
