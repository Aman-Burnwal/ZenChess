import AsyncStorage from '@react-native-async-storage/async-storage';

export const STATS_KEY = 'zenchess:player_stats';

export interface PersistedStats {
  streak: number;
  lastLoginDate: string; // 'YYYY-MM-DD'
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  /** Running sum of per-game accuracy (0–100). Divide by totalGames for average. */
  totalAccuracy: number;
}

export const DEFAULT_STATS: PersistedStats = {
  streak: 0,
  lastLoginDate: '',
  totalGames: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  totalAccuracy: 0,
};

export const loadStats = async (): Promise<PersistedStats | null> => {
  try {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedStats;
  } catch {
    return null;
  }
};

export const saveStats = async (stats: PersistedStats): Promise<void> => {
  try {
    await AsyncStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // best-effort; non-fatal
  }
};
