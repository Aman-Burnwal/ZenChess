import { create } from 'zustand';
import { Chess } from 'chess.js';

interface ChessState {
  game: Chess;
  fen: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isGameOver: boolean;
  moveHistory: string[];
  move: (from: string, to: string, promotion?: string) => boolean;
  resetGame: () => void;
}

const createGame = () => new Chess();

const updateState = (game: Chess): Partial<ChessState> => ({
  fen: game.fen(),
  isCheck: game.inCheck(),
  isCheckmate: game.isCheckmate(),
  isGameOver: game.isGameOver(),
  moveHistory: game.history({ verbose: false }),
});

export const useChessStore = create<ChessState>((set, get) => {
  const initialGame = createGame();

  return {
    game: initialGame,
    fen: initialGame.fen(),
    isCheck: false,
    isCheckmate: false,
    isGameOver: false,
    moveHistory: [],
    move: (from: string, to: string, promotion?: string) => {
      const { game } = get();
      try {
        const moveResult = game.move({
          from,
          to,
          promotion: promotion || 'q',
        });
        if (moveResult) {
          set({ game, ...updateState(game) });
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    resetGame: () => {
      const game = createGame();
      set({
        game,
        ...updateState(game),
      });
    },
  };
});
