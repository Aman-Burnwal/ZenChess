import { create } from 'zustand';

export type SideChoice = 'white' | 'black' | 'random';

const DEFAULT_USER1_NAME = 'User 1';
const DEFAULT_USER2_NAME = 'User 2';

const normalizeName = (name: string, fallback: string): string => {
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed : fallback;
};

const resolveSeats = (
  user1Name: string,
  user2Name: string,
  sideChoice: SideChoice,
): { whitePlayerName: string; blackPlayerName: string } => {
  if (sideChoice === 'white') {
    return { whitePlayerName: user1Name, blackPlayerName: user2Name };
  }
  if (sideChoice === 'black') {
    return { whitePlayerName: user2Name, blackPlayerName: user1Name };
  }
  return Math.random() < 0.5
    ? { whitePlayerName: user1Name, blackPlayerName: user2Name }
    : { whitePlayerName: user2Name, blackPlayerName: user1Name };
};

interface MatchSetupState {
  user1Name: string;
  user2Name: string;
  sideChoice: SideChoice;
  whitePlayerName: string;
  blackPlayerName: string;
  applySetup: (params: {
    user1Name: string;
    user2Name: string;
    sideChoice: SideChoice;
  }) => void;
}

export const useMatchSetupStore = create<MatchSetupState>((set) => ({
  user1Name: DEFAULT_USER1_NAME,
  user2Name: DEFAULT_USER2_NAME,
  sideChoice: 'random',
  whitePlayerName: DEFAULT_USER1_NAME,
  blackPlayerName: DEFAULT_USER2_NAME,

  applySetup: ({ user1Name, user2Name, sideChoice }) => {
    const safeUser1 = normalizeName(user1Name, DEFAULT_USER1_NAME);
    const safeUser2 = normalizeName(user2Name, DEFAULT_USER2_NAME);
    const seats = resolveSeats(safeUser1, safeUser2, sideChoice);

    set({
      user1Name: safeUser1,
      user2Name: safeUser2,
      sideChoice,
      whitePlayerName: seats.whitePlayerName,
      blackPlayerName: seats.blackPlayerName,
    });
  },
}));
