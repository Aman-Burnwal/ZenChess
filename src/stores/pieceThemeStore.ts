/**
 * pieceThemeStore.ts
 * Persists the active piece-theme selection.
 * Only supporters can apply themes with requiresSupporter = true.
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_THEME_ID, getThemeById, type PieceTheme } from '../config/pieceThemes';

const THEME_STORAGE_KEY = 'zenchess:piece_theme';

export interface PieceThemeStoreState {
  activeThemeId: string;
  activeTheme: PieceTheme;

  /** Call on app start to restore selection from storage */
  initTheme: () => Promise<void>;

  /** Set theme — caller is responsible for gating on supporter status */
  setTheme: (id: string) => Promise<void>;
}

export const usePieceThemeStore = create<PieceThemeStoreState>((set) => ({
  activeThemeId: DEFAULT_THEME_ID,
  activeTheme: getThemeById(DEFAULT_THEME_ID),

  initTheme: async () => {
    try {
      const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (saved) {
        const theme = getThemeById(saved);
        set({ activeThemeId: theme.id, activeTheme: theme });
      }
    } catch {
      // keep defaults
    }
  },

  setTheme: async (id: string) => {
    const theme = getThemeById(id);
    set({ activeThemeId: theme.id, activeTheme: theme });
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch {
      // best-effort
    }
  },
}));
