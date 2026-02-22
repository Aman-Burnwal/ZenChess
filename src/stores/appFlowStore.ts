import { create } from 'zustand';

export type ScreenState = 'home' | 'pregame' | 'game' | 'result';

interface AppFlowState {
  currentScreen: ScreenState;
  setScreen: (screen: ScreenState) => void;
}

export const useAppFlowStore = create<AppFlowState>((set) => ({
  currentScreen: 'home',
  setScreen: (screen: ScreenState) => set({ currentScreen: screen }),
}));
