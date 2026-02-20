import { useCallback } from 'react';
import { useChessStore } from '../stores/chessStore';
import { useChessClock } from './useChessClock';
import { getBestMove, DifficultyLevel } from '../services/stockfishService';

export const useChessLogic = () => {
  const {
    fen,
    isCheck,
    isCheckmate,
    isGameOver,
    moveHistory,
    move: makeMove,
    resetGame,
  } = useChessStore();

  const { switchTurn, isRunning, currentTurn } = useChessClock();

  const move = useCallback(
    (from: string, to: string, promotion?: string) => {
      const success = makeMove(from, to, promotion);
      if (success) {
        const moveNotation = `${from}${to}`;
        switchTurn(moveNotation);
      }
      return success;
    },
    [makeMove, switchTurn],
  );

  const getBestMoveFromEngine = async (
    difficulty: DifficultyLevel,
  ): Promise<string | null> => {
    return getBestMove(fen, difficulty);
  };

  return {
    board: fen,
    move,
    isCheck,
    isCheckmate,
    isGameOver,
    moveHistory,
    resetGame,
    getBestMove: getBestMoveFromEngine,
    isClockRunning: isRunning,
    currentTurn,
  };
};
