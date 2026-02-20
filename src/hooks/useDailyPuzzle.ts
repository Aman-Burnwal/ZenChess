import { useEffect } from 'react';
import { usePuzzleStore } from '../stores/puzzleStore';

export const useDailyPuzzle = () => {
  const {
    puzzle,
    isLoading,
    error,
    isPuzzleMode,
    puzzleFen,
    isSolved,
    isSheetOpen,
    loadPuzzle,
    startSolve,
    recordMove,
    exitPuzzle,
    openSheet,
    closeSheet,
  } = usePuzzleStore();

  useEffect(() => {
    loadPuzzle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    puzzle,
    isLoading,
    error,
    isPuzzleMode,
    puzzleFen,
    isSolved,
    isSheetOpen,
    startSolve,
    recordMove,
    exitPuzzle,
    openSheet,
    closeSheet,
  };
};
