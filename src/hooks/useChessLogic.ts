import { useChessStore } from '../stores/chessStore';
import { getBestMove, DifficultyLevel } from '../services/stockfishService';

export const useChessLogic = () => {
  const {
    fen,
    isCheck,
    isCheckmate,
    isGameOver,
    moveHistory,
    move,
    resetGame,
  } = useChessStore();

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
  };
};
