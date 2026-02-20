import { create } from 'zustand';

export type TimeControl = 'Bullet' | 'Blitz' | 'Rapid';

export interface MoveTimeRecord {
  moveNumber: number;
  move: string;
  timeSpent: number;
  clockBefore: number;
  clockAfter: number;
}

export interface PlayerClock {
  remainingTime: number;
  isActive: boolean;
  isBerserk: boolean;
}

interface ChessClockState {
  timeControl: TimeControl;
  whiteClock: PlayerClock;
  blackClock: PlayerClock;
  currentTurn: 'white' | 'black';
  moveTimes: MoveTimeRecord[];
  isRunning: boolean;
  increment: number;
  setTimeControl: (control: TimeControl) => void;
  toggleBerserk: (color: 'white' | 'black') => void;
  startClock: () => void;
  stopClock: () => void;
  switchTurn: (move: string) => void;
  resetClock: () => void;
}

const TIME_CONTROLS: Record<TimeControl, number> = {
  Bullet: 60,
  Blitz: 300,
  Rapid: 600,
};

const INCREMENT: Record<TimeControl, number> = {
  Bullet: 1,
  Blitz: 3,
  Rapid: 5,
};

const createInitialClock = (): PlayerClock => ({
  remainingTime: TIME_CONTROLS.Bullet,
  isActive: false,
  isBerserk: false,
});

export const useChessClock = create<ChessClockState>((set, get) => ({
  timeControl: 'Bullet',
  whiteClock: createInitialClock(),
  blackClock: createInitialClock(),
  currentTurn: 'white',
  moveTimes: [],
  isRunning: false,
  increment: INCREMENT.Bullet,

  setTimeControl: (control: TimeControl) => {
    const time = TIME_CONTROLS[control];
    set({
      timeControl: control,
      increment: INCREMENT[control],
      whiteClock: { remainingTime: time, isActive: false, isBerserk: false },
      blackClock: { remainingTime: time, isActive: false, isBerserk: false },
      moveTimes: [],
      currentTurn: 'white',
      isRunning: false,
    });
  },

  toggleBerserk: (color: 'white' | 'black') => {
    const clock = color === 'white' ? 'whiteClock' : 'blackClock';
    set(state => ({
      [clock]: {
        ...state[clock],
        isBerserk: !state[clock].isBerserk,
        remainingTime: state[clock].isBerserk
          ? state[clock].remainingTime * 2
          : Math.floor(state[clock].remainingTime / 2),
      },
    }));
  },

  startClock: () => {
    set(state => {
      const activeClock =
        state.currentTurn === 'white' ? 'whiteClock' : 'blackClock';
      return {
        isRunning: true,
        [activeClock]: {
          ...state[activeClock],
          isActive: true,
        },
      };
    });
  },

  stopClock: () => {
    set(state => {
      const activeClock =
        state.currentTurn === 'white' ? 'whiteClock' : 'blackClock';
      return {
        isRunning: false,
        [activeClock]: {
          ...state[activeClock],
          isActive: false,
        },
      };
    });
  },

  switchTurn: (move: string) => {
    const state = get();
    const currentClock =
      state.currentTurn === 'white' ? 'whiteClock' : 'blackClock';
    const currentPlayer = state[currentClock];
    const clockBefore = currentPlayer.remainingTime;

    setTimeout(() => {
      const newState = useChessClock.getState();
      const updatedClock =
        newState.currentTurn === 'white' ? 'whiteClock' : 'blackClock';
      const updatedPlayer = newState[updatedClock];
      const timeSpent = clockBefore - updatedPlayer.remainingTime;

      const newMoveRecord: MoveTimeRecord = {
        moveNumber: Math.floor(newState.moveTimes.length / 2) + 1,
        move,
        timeSpent,
        clockBefore,
        clockAfter: updatedPlayer.remainingTime,
      };

      const nextTurn = newState.currentTurn === 'white' ? 'black' : 'white';
      const nextClock = nextTurn === 'white' ? 'whiteClock' : 'blackClock';
      const nextPlayer = newState[nextClock];
      const increment = newState.increment;

      useChessClock.setState({
        moveTimes: [...newState.moveTimes, newMoveRecord],
        [currentClock]: {
          ...updatedPlayer,
          remainingTime: updatedPlayer.remainingTime + increment,
          isActive: false,
        },
        [nextClock]: {
          ...nextPlayer,
          isActive: true,
        },
        currentTurn: nextTurn,
        isRunning: true,
      });
    }, 0);
  },

  resetClock: () => {
    const { timeControl } = get();
    const time = TIME_CONTROLS[timeControl];
    set({
      whiteClock: { remainingTime: time, isActive: false, isBerserk: false },
      blackClock: { remainingTime: time, isActive: false, isBerserk: false },
      currentTurn: 'white',
      moveTimes: [],
      isRunning: false,
    });
  },
}));

export const getPGNWithTimes = (moveTimes: MoveTimeRecord[]): string => {
  return moveTimes.map(t => `{[${t.timeSpent}s]} ${t.move}`).join(' ');
};
