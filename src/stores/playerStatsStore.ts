import { create } from 'zustand';
import {
  loadStats,
  saveStats,
  DEFAULT_STATS,
  PersistedStats,
} from '../services/statsStorage';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type GameOutcome = 'win' | 'loss' | 'draw';

export interface PlayerStatsState extends PersistedStats {
  isLoaded: boolean;

  /** Load persisted stats and compute today's streak on app open. */
  initStats: () => Promise<void>;

  /**
   * Call once per app open (after initStats).
   * Increments streak if last login was exactly yesterday.
   * Resets streak to 1 if gap > 1 day.
   */
  recordLogin: () => Promise<void>;

  /**
   * Record the result of a completed game.
   * @param outcome  'win' | 'loss' | 'draw'
   * @param accuracy 0–100 estimated accuracy for that game (pass 0 if unknown)
   */
  recordGameResult: (outcome: GameOutcome, accuracy?: number) => Promise<void>;
}

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------

/** Returns today as 'YYYY-MM-DD' in local time (no network calls). */
const todayStr = (): string => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/** Number of calendar days between two 'YYYY-MM-DD' strings. */
const daysBetween = (a: string, b: string): number => {
  if (!a || !b) return Infinity;
  const msA = new Date(a).setHours(0, 0, 0, 0);
  const msB = new Date(b).setHours(0, 0, 0, 0);
  return Math.round(Math.abs(msB - msA) / 86_400_000);
};

// ---------------------------------------------------------------------------
// Derived selectors (pure functions — compute on demand, not stored state)
// ---------------------------------------------------------------------------

/** Win rate as a percentage, or 0 if no games played. */
export const getWinRate = (stats: PersistedStats): number =>
  stats.totalGames > 0
    ? Math.round((stats.wins / stats.totalGames) * 100)
    : 0;

/** Average accuracy per game (0–100), or 0 if no games played. */
export const getAverageAccuracy = (stats: PersistedStats): number =>
  stats.totalGames > 0
    ? Math.round(stats.totalAccuracy / stats.totalGames)
    : 0;

/** Win / loss / draw breakdown as percentages (for display). */
export const getRatioBreakdown = (
  stats: PersistedStats,
): { winPct: number; lossPct: number; drawPct: number } => {
  if (stats.totalGames === 0) return { winPct: 0, lossPct: 0, drawPct: 0 };
  return {
    winPct: Math.round((stats.wins / stats.totalGames) * 100),
    lossPct: Math.round((stats.losses / stats.totalGames) * 100),
    drawPct: Math.round((stats.draws / stats.totalGames) * 100),
  };
};

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const usePlayerStatsStore = create<PlayerStatsState>((set, get) => ({
  ...DEFAULT_STATS,
  isLoaded: false,

  initStats: async () => {
    const persisted = await loadStats();
    if (persisted) {
      set({ ...persisted, isLoaded: true });
    } else {
      set({ ...DEFAULT_STATS, isLoaded: true });
    }
  },

  recordLogin: async () => {
    const state = get();
    if (!state.isLoaded) return;

    const today = todayStr();
    if (state.lastLoginDate === today) {
      // Already recorded today — no-op
      return;
    }

    const days = daysBetween(state.lastLoginDate, today);
    const newStreak = days === 1 ? state.streak + 1 : 1;

    const updated: PersistedStats = {
      streak: newStreak,
      lastLoginDate: today,
      totalGames: state.totalGames,
      wins: state.wins,
      losses: state.losses,
      draws: state.draws,
      totalAccuracy: state.totalAccuracy,
    };

    set(updated);
    await saveStats(updated);
  },

  recordGameResult: async (outcome: GameOutcome, accuracy = 0) => {
    const state = get();
    if (!state.isLoaded) return;

    const clampedAccuracy = Math.max(0, Math.min(100, accuracy));

    const updated: PersistedStats = {
      streak: state.streak,
      lastLoginDate: state.lastLoginDate,
      totalGames: state.totalGames + 1,
      wins: state.wins + (outcome === 'win' ? 1 : 0),
      losses: state.losses + (outcome === 'loss' ? 1 : 0),
      draws: state.draws + (outcome === 'draw' ? 1 : 0),
      totalAccuracy: state.totalAccuracy + clampedAccuracy,
    };

    set(updated);
    await saveStats(updated);
  },
}));
