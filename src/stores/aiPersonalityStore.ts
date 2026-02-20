import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DifficultyLevel } from '../services/stockfishService';

// DifficultyLevel is already: 'The Blunderer' | 'The Aggressive Teen' | 'The Defensive Grandmaster'
export type AIPersonality = DifficultyLevel;

const STORAGE_KEY = 'zenchess:ai_personality';
const DEFAULT_PERSONALITY: AIPersonality = 'The Blunderer';

interface AIPersonalityState {
  selected: AIPersonality;
  isLoaded: boolean;
  /** Load persisted selection from AsyncStorage on app start. */
  initPersonality: () => Promise<void>;
  /** Set and persist a new personality. */
  setPersonality: (personality: AIPersonality) => Promise<void>;
}

export const useAIPersonalityStore = create<AIPersonalityState>((set) => ({
  selected: DEFAULT_PERSONALITY,
  isLoaded: false,

  initPersonality: async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        set({ selected: stored as AIPersonality, isLoaded: true });
      } else {
        set({ isLoaded: true });
      }
    } catch {
      set({ isLoaded: true });
    }
  },

  setPersonality: async (personality: AIPersonality) => {
    set({ selected: personality });
    try {
      await AsyncStorage.setItem(STORAGE_KEY, personality);
    } catch {
      // best-effort; non-fatal
    }
  },
}));
