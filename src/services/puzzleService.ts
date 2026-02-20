import AsyncStorage from '@react-native-async-storage/async-storage';

const LICHESS_DAILY_PUZZLE_URL = 'https://lichess.org/api/puzzle/daily';
const CACHE_KEY = 'zenchess:daily_puzzle';
const CACHE_DATE_KEY = 'zenchess:daily_puzzle_date';

export interface DailyPuzzle {
  id: string;
  rating: number;
  fen: string;   // position BEFORE the puzzle starts (pre-setup move position)
  moves: string[]; // moves[0] = opponent's setup move, moves[1] = correct solver move
  themes: string[];
  url: string;
}

/** Returns today's date as YYYY-MM-DD in the local timezone */
const todayString = (): string => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

/**
 * Normalises the raw Lichess API response into a DailyPuzzle.
 * Lichess response shape (simplified):
 * {
 *   puzzle: { id, rating, solution: string[], themes: string[] },
 *   game:   { pgn: string, ... }
 * }
 * The FEN we need is NOT in the response directly — instead Lichess gives the
 * full game PGN and we derive the pre-puzzle FEN ourselves using chess.js.
 *
 * However, the API also exposes puzzle.fen (the initial position of the puzzle).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const normalise = (raw: any): DailyPuzzle => {
  const puzzle = raw.puzzle;
  // puzzle.fen is the board position AFTER the last game move, BEFORE any puzzle moves.
  // puzzle.solution contains the full move sequence (opponent + player moves) as UCI strings.
  return {
    id: puzzle.id,
    rating: puzzle.rating,
    fen: puzzle.fen,
    moves: puzzle.solution as string[],
    themes: (puzzle.themes ?? []) as string[],
    url: `https://lichess.org/training/${puzzle.id}`,
  };
};

/** Attempt to load a puzzle from the local cache; returns null on miss. */
export const getCachedPuzzle = async (): Promise<DailyPuzzle | null> => {
  try {
    const [cached, cachedDate] = await AsyncStorage.multiGet([
      CACHE_KEY,
      CACHE_DATE_KEY,
    ]);
    const puzzleJson = cached[1];
    const dateStr = cachedDate[1];

    if (puzzleJson && dateStr === todayString()) {
      return JSON.parse(puzzleJson) as DailyPuzzle;
    }
    return null;
  } catch {
    return null;
  }
};

/** Persist a puzzle and the current date to AsyncStorage. */
export const cachePuzzle = async (puzzle: DailyPuzzle): Promise<void> => {
  try {
    await AsyncStorage.multiSet([
      [CACHE_KEY, JSON.stringify(puzzle)],
      [CACHE_DATE_KEY, todayString()],
    ]);
  } catch {
    // best-effort; non-fatal
  }
};

/**
 * Fetches today's daily puzzle.
 * 1. Check cache first (same-day TTL).
 * 2. Fallback to Lichess API if cache miss or stale.
 */
export const fetchDailyPuzzle = async (): Promise<DailyPuzzle> => {
  // 1. Cache hit?
  const cached = await getCachedPuzzle();
  if (cached) {
    return cached;
  }

  // 2. Network fetch
  const response = await fetch(LICHESS_DAILY_PUZZLE_URL, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Lichess API error: ${response.status}`);
  }

  const raw = await response.json();
  const puzzle = normalise(raw);

  // 3. Persist
  await cachePuzzle(puzzle);
  return puzzle;
};
