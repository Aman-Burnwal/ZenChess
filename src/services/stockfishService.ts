export type DifficultyLevel =
  | 'The Blunderer'
  | 'The Aggressive Teen'
  | 'The Defensive Grandmaster';

export const DIFFICULTY_SKILL_MAP: Record<DifficultyLevel, number> = {
  'The Blunderer': 1,
  'The Aggressive Teen': 8,
  'The Defensive Grandmaster': 20,
};

interface StockfishEngine {
  start: () => void;
  stop: () => void;
  send: (command: string) => void;
  onOutput: (callback: (line: string) => void) => void;
  shutdown: () => void;
}

let stockfishModule: StockfishEngine | null = null;
let outputCallback: ((line: string) => void) | null = null;
let isInitialized = false;

const initStockfish = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (isInitialized && stockfishModule) {
      resolve();
      return;
    }

    try {
      const {
        mainLoop,
        shutdownStockfish,
        sendCommand,
        readNextOutput,
      } = require('react-native-stockfish-chess-engine');

      const eventEmitter = require('react-native').NativeModules
        .ReactNativeStockfishChessEngine
        ? new (require('react-native').NativeEventEmitter)(
            require('react-native').NativeModules.ReactNativeStockfishChessEngine,
          )
        : null;

      stockfishModule = {
        start: () => {
          mainLoop();
        },
        stop: () => {
          sendCommand('stop');
        },
        send: (command: string) => {
          sendCommand(command);
          readNextOutput();
        },
        onOutput: (callback: (line: string) => void) => {
          outputCallback = callback;
          if (eventEmitter) {
            eventEmitter.addListener('stockfish-output', (line: string) => {
              if (outputCallback) {
                outputCallback(line);
              }
            });
          }
        },
        shutdown: () => {
          shutdownStockfish();
          isInitialized = false;
          stockfishModule = null;
        },
      };

      stockfishModule.start();
      isInitialized = true;
      resolve();
    } catch (error) {
      reject(new Error(`Stockfish not available: ${error}`));
    }
  });
};

export const getBestMove = async (
  fen: string,
  difficulty: DifficultyLevel,
  movetime: number = 1000,
): Promise<string | null> => {
  return new Promise(async (resolve, reject) => {
    try {
      await initStockfish();

      if (!stockfishModule) {
        reject(new Error('Stockfish not initialized'));
        return;
      }

      const skillLevel = DIFFICULTY_SKILL_MAP[difficulty];
      let bestMove: string | null = null;

      stockfishModule.onOutput((line: string) => {
        if (line.startsWith('bestmove')) {
          const move = line.split(' ')[1];
          bestMove = move;
          resolve(move);
        }
      });

      stockfishModule.send(`setoption name Skill Level value ${skillLevel}`);
      stockfishModule.send(`position fen ${fen}`);
      stockfishModule.send(`go movetime ${movetime}`);

      setTimeout(() => {
        if (!bestMove) {
          stockfishModule?.stop();
          resolve(null);
        }
      }, movetime + 500);
    } catch (error) {
      reject(error);
    }
  });
};

export const shutdownEngine = () => {
  if (stockfishModule) {
    stockfishModule.shutdown();
  }
};
