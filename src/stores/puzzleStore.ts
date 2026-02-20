import { create } from 'zustand';
import { Chess } from 'chess.js';
import { fetchDailyPuzzle, DailyPuzzle } from '../services/puzzleService';

/**
 * The Lichess daily puzzle `moves` array:
 *   moves[0] – the opponent's "setup" move (applied automatically to reach the puzzle position)
 *   moves[1] – the correct first move the solver must play
 *   moves[2..] – subsequent engine/player moves (out of scope for v1)
 *
 * UCI format: e2e4, e1g1 (castling), e7e8q (promotion)
 */

interface PuzzleStore {
  puzzle: DailyPuzzle | null;
  isLoading: boolean;
  error: string | null;

  /** True while the board is locked in puzzle solve mode */
  isPuzzleMode: boolean;
  /** The FEN after the opponent's setup move — this is what the solver sees */
  puzzleFen: string | null;
  /** Whether the player has played the correct move */
  isSolved: boolean;
  /** Whether the sheet should be visible */
  isSheetOpen: boolean;

  loadPuzzle: () => Promise<void>;
  /**
   * Enter puzzle mode: applies moves[0] to derive the FEN the player will see,
   * then locks the board.
   */
  startSolve: () => void;
  /**
   * Called after the player makes a move in puzzle mode.
   * Returns true if the move is the correct solution move.
   */
  recordMove: (uciMove: string) => boolean;
  /** Exit puzzle mode and restore normal game play */
  exitPuzzle: () => void;
  openSheet: () => void;
  closeSheet: () => void;
}

/** Apply a UCI move string to a Chess instance and return the new FEN. */
const applyUciMove = (fen: string, uci: string): string | null => {
  try {
    const game = new Chess(fen);
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci.length === 5 ? uci[4] : undefined;
    const result = game.move({ from, to, promotion });
    return result ? game.fen() : null;
  } catch {
    return null;
  }
};

export const usePuzzleStore = create<PuzzleStore>((set, get) => ({
  puzzle: null,
  isLoading: false,
  error: null,
  isPuzzleMode: false,
  puzzleFen: null,
  isSolved: false,
  isSheetOpen: false,

  loadPuzzle: async () => {
    set({ isLoading: true, error: null });
    try {
      const puzzle = await fetchDailyPuzzle();
      set({ puzzle, isLoading: false, isSheetOpen: true });
    } catch (e) {
      set({
        error: e instanceof Error ? e.message : 'Failed to load puzzle',
        isLoading: false,
      });
    }
  },

  startSolve: () => {
    const { puzzle } = get();
    if (!puzzle) {
      return;
    }

    // Apply moves[0] (the opponent's move) so the user sees the position they need to solve.
    const solveFen = applyUciMove(puzzle.fen, puzzle.moves[0]);
    if (!solveFen) {
      console.warn('[PuzzleStore] Could not apply setup move:', puzzle.moves[0]);
      return;
    }

    set({ isPuzzleMode: true, puzzleFen: solveFen, isSolved: false });
  },

  recordMove: (uciMove: string): boolean => {
    const { puzzle } = get();
    if (!puzzle || puzzle.moves.length < 2) {
      return false;
    }

    const correctMove = puzzle.moves[1].toLowerCase();
    const playedMove = uciMove.toLowerCase();
    const isCorrect = playedMove === correctMove;

    if (isCorrect) {
      set({ isSolved: true, isPuzzleMode: false });
    }
    return isCorrect;
  },

  exitPuzzle: () => {
    set({ isPuzzleMode: false, puzzleFen: null, isSolved: false });
  },

  openSheet: () => set({ isSheetOpen: true }),
  closeSheet: () => set({ isSheetOpen: false }),
}));
