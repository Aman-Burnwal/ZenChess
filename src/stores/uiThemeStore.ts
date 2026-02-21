import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getUiThemeById, type UiThemeTokens, UI_THEMES } from '../theme';

const STORAGE_KEY = 'zenchess_theme';

interface UiThemeState {
  themeId: string;
  theme: UiThemeTokens;
  setTheme: (id: string) => void;
  loadSavedTheme: () => Promise<void>;
}

export const useUiThemeStore = create<UiThemeState>((set) => ({
  themeId: 'classic',
  theme: getUiThemeById('classic'),
  setTheme: (id: string) => {
    const theme = getUiThemeById(id);
    set({ themeId: id, theme });
    // Persist asynchronously — no await needed here
    AsyncStorage.setItem(STORAGE_KEY, id).catch(() => {});
  },
  loadSavedTheme: async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        const theme = getUiThemeById(saved);
        set({ themeId: saved, theme });
      }
    } catch {
      // Fall back to default
    }
  },
}));
