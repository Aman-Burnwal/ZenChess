import { create } from 'zustand';

interface ZenModeState {
  isZenMode: boolean;
  remainingTime: number;
  totalTime: number;
  isTimerRunning: boolean;
  toggleZenMode: () => void;
  setRemainingTime: (time: number) => void;
  setTotalTime: (time: number) => void;
  startTimer: () => void;
  stopTimer: () => void;
  resetTimer: () => void;
}

const DEFAULT_GAME_TIME = 600;

export const useZenModeStore = create<ZenModeState>((set, get) => ({
  isZenMode: true,
  remainingTime: DEFAULT_GAME_TIME,
  totalTime: DEFAULT_GAME_TIME,
  isTimerRunning: false,
  toggleZenMode: () => set(state => ({ isZenMode: !state.isZenMode })),
  setRemainingTime: (time: number) => set({ remainingTime: time }),
  setTotalTime: (time: number) => set({ totalTime: time }),
  startTimer: () => set({ isTimerRunning: true }),
  stopTimer: () => set({ isTimerRunning: false }),
  resetTimer: () => {
    const { totalTime } = get();
    set({ remainingTime: totalTime, isTimerRunning: false });
  },
}));
