import { create } from 'zustand';
import { Chess } from 'chess.js';

/** Captured piece info */
export interface CapturedPiece {
  type: string; // p, n, b, r, q
  color: 'white' | 'black';
}

interface ChessState {
  game: Chess;
  fen: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isGameOver: boolean;
  moveHistory: string[];
  /** Pieces captured so far, grouped implicitly by color */
  capturedPieces: CapturedPiece[];
  /** Last move (from/to) for animation tracking */
  lastMove: { from: string; to: string } | null;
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
    capturedPieces: [],
    lastMove: null,
    move: (from: string, to: string, promotion?: string) => {
      const { game, capturedPieces } = get();
      try {
        const moveResult = game.move({
          from,
          to,
          promotion: promotion || 'q',
        });
        if (moveResult) {
          // Track captured piece
          let newCaptured = capturedPieces;
          if (moveResult.captured) {
            const capturedColor = moveResult.color === 'w' ? 'black' : 'white';
            newCaptured = [
              ...capturedPieces,
              { type: moveResult.captured, color: capturedColor },
            ];
          }
          set({
            game,
            capturedPieces: newCaptured,
            lastMove: { from, to },
            ...updateState(game),
          });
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
        capturedPieces: [],
        lastMove: null,
        ...updateState(game),
      });
    },
  };
});
