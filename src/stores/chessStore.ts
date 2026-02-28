import { create } from 'zustand';
import { Chess, Move, Square } from 'chess.js';

/** Captured piece info */
export interface CapturedPiece {
  type: string; // p, n, b, r, q
  color: 'white' | 'black';
}

/** History state for undo/redo */
interface GameState {
  game: Chess;
  fen: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isGameOver: boolean;
  moveHistory: string[];
  capturedPieces: CapturedPiece[];
  lastMove: { from: string; to: string } | null;
}

interface ChessState extends GameState {
  move: (from: string, to: string, promotion?: string) => boolean;
  undo: () => boolean;
  redo: () => boolean;
  canUndo: () => boolean;
  canRedo: () => boolean;
  resetGame: () => void;
  /** Draw offer status */
  drawOffered: boolean;
  offerDraw: () => void;
  acceptDraw: () => boolean;
  declineDraw: () => void;
  isDrawOffered: () => boolean;
}

const createGame = () => new Chess();

const updateState = (game: Chess): Partial<GameState> => ({
  fen: game.fen(),
  isCheck: game.inCheck(),
  isCheckmate: game.isCheckmate(),
  isGameOver: game.isGameOver(),
  moveHistory: game.history({ verbose: false }),
});

export const useChessStore = create<ChessState>((set, get) => {
  const initialGame = createGame();

  // History stack for undo/redo
  let historyStack: GameState[] = [];
  let historyIndex = -1;

  const saveState = () => {
    const state = get();
    const gameCopy = new Chess(state.game.fen());
    const gameState: GameState = {
      game: gameCopy,
      fen: state.fen,
      isCheck: state.isCheck,
      isCheckmate: state.isCheckmate,
      isGameOver: state.isGameOver,
      moveHistory: [...state.moveHistory],
      capturedPieces: [...state.capturedPieces],
      lastMove: state.lastMove ? { ...state.lastMove } : null,
    };

    // Remove any redo states
    historyStack = historyStack.slice(0, historyIndex + 1);
    historyStack.push(gameState);
    historyIndex = historyStack.length - 1;

    // Limit stack size
    if (historyStack.length > 50) {
      historyStack = historyStack.slice(-50);
      historyIndex = historyStack.length - 1;
    }
  };

  return {
    game: initialGame,
    fen: initialGame.fen(),
    isCheck: false,
    isCheckmate: false,
    isGameOver: false,
    moveHistory: [],
    capturedPieces: [],
    lastMove: null,
    drawOffered: false,
    move: (from: string, to: string, promotion?: string) => {
      const { game, capturedPieces, drawOffered } = get();
      try {
        // Check if move is valid first
        const moves = game.moves({ square: from as Square, verbose: true });
        const isLegalMove = moves.some((m: Move) => m.to === to);

        if (!isLegalMove) {
          return false;
        }

        // Save state before making move
        saveState();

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
            drawOffered: false, // Reset draw offer after a move
            ...updateState(game),
          });
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    undo: () => {
      const { game, capturedPieces } = get();

      if (historyIndex < 0) return false;

      const previousState = historyStack[historyIndex];
      historyIndex--;

      if (historyIndex >= 0) {
        const state = historyStack[historyIndex];
        set({
          game: state.game,
          fen: state.fen,
          isCheck: state.isCheck,
          isCheckmate: state.isCheckmate,
          isGameOver: state.isGameOver,
          moveHistory: state.moveHistory,
          capturedPieces: state.capturedPieces,
          lastMove: state.lastMove,
          drawOffered: false,
        });
      } else {
        // Reset to initial
        const newGame = createGame();
        set({
          game: newGame,
          fen: newGame.fen(),
          isCheck: false,
          isCheckmate: false,
          isGameOver: false,
          moveHistory: [],
          capturedPieces: [],
          lastMove: null,
          drawOffered: false,
          ...updateState(newGame),
        });
      }
      return true;
    },
    redo: () => {
      if (historyIndex >= historyStack.length - 1) return false;

      historyIndex++;
      const state = historyStack[historyIndex];

      set({
        game: state.game,
        fen: state.fen,
        isCheck: state.isCheck,
        isCheckmate: state.isCheckmate,
        isGameOver: state.isGameOver,
        moveHistory: state.moveHistory,
        capturedPieces: state.capturedPieces,
        lastMove: state.lastMove,
        drawOffered: false,
      });
      return true;
    },
    canUndo: () => historyIndex >= 0,
    canRedo: () => historyIndex < historyStack.length - 1,
    offerDraw: () => {
      set({ drawOffered: true });
    },
    acceptDraw: () => {
      const { game } = get();
      if (game.isGameOver()) return false;

      // Mutual agreement draw overrides the engine state
      saveState();
      set({
        game,
        isGameOver: true,
        isCheckmate: false,
        drawOffered: false,
      });
      return true;
    },
    declineDraw: () => {
      set({ drawOffered: false });
    },
    isDrawOffered: () => get().drawOffered,
    resetGame: () => {
      const game = createGame();
      historyStack = [];
      historyIndex = -1;
      set({
        game,
        capturedPieces: [],
        lastMove: null,
        drawOffered: false,
        ...updateState(game),
      });
    },
  };
});
