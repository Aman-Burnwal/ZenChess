import { create } from 'zustand';

interface ZenModeState {
  isZenMode: boolean;
  totalTime: number;
  isTimerRunning: boolean;
  whiteTime: number;
  blackTime: number;
  currentTimerTurn: 'w' | 'b';
  incrementSeconds: number;
  toggleZenMode: () => void;
  setTotalTime: (time: number, increment?: number) => void;
  startTimer: () => void;
  stopTimer: () => void;
  resetTimer: () => void;
  switchTurn: (justMovedTurn: 'w' | 'b') => void;
  tick: () => void;
}

const DEFAULT_GAME_TIME = 600; // 10 minutes

export const useZenModeStore = create<ZenModeState>((set, get) => ({
  isZenMode: true,
  totalTime: DEFAULT_GAME_TIME,
  isTimerRunning: false,
  whiteTime: DEFAULT_GAME_TIME,
  blackTime: DEFAULT_GAME_TIME,
  currentTimerTurn: 'w',
  incrementSeconds: 0,

  toggleZenMode: () => set(state => ({ isZenMode: !state.isZenMode })),

  setTotalTime: (time: number, increment: number = 0) =>
    set({ totalTime: time, whiteTime: time, blackTime: time, incrementSeconds: increment }),

  startTimer: () => set({ isTimerRunning: true }),

  stopTimer: () => set({ isTimerRunning: false }),

  resetTimer: () => {
    const { totalTime } = get();
    set({
      whiteTime: totalTime,
      blackTime: totalTime,
      isTimerRunning: false,
      currentTimerTurn: 'w',
    });
  },

  // Call this AFTER a move: justMovedTurn is who just moved.
  // We give them their increment, then start the opponent's clock.
  switchTurn: (justMovedTurn: 'w' | 'b') => {
    const { whiteTime, blackTime, incrementSeconds } = get();
    if (justMovedTurn === 'w') {
      set({
        whiteTime: whiteTime + incrementSeconds,
        currentTimerTurn: 'b',
        isTimerRunning: true,
      });
    } else {
      set({
        blackTime: blackTime + incrementSeconds,
        currentTimerTurn: 'w',
        isTimerRunning: true,
      });
    }
  },

  tick: () => {
    const { isTimerRunning, whiteTime, blackTime, currentTimerTurn } = get();
    if (!isTimerRunning) return;

    if (currentTimerTurn === 'w') {
      if (whiteTime <= 1) {
        set({ whiteTime: 0, isTimerRunning: false });
        return;
      }
      set({ whiteTime: whiteTime - 1 });
    } else {
      if (blackTime <= 1) {
        set({ blackTime: 0, isTimerRunning: false });
        return;
      }
      set({ blackTime: blackTime - 1 });
    }
  },
}));

