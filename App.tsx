import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import {
  GestureHandlerRootView,
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { GameBoard } from './src/components/GameBoard';
import { Timer } from './src/components/Timer';
import { MoveHistoryPanel } from './src/components/MoveHistoryPanel';
import { AnalysisPanel } from './src/components/AnalysisPanel';
import { DailyPuzzleSheet } from './src/components/DailyPuzzleSheet';
import { StreakFlame } from './src/components/StreakFlame';
import { SupportButton } from './src/components/SupportButton';
import { SupporterBadge } from './src/components/SupporterBadge';
import { PieceThemeSelector } from './src/components/PieceThemeSelector';
import { useChessLogic } from './src/hooks/useChessLogic';
import { useDailyPuzzle } from './src/hooks/useDailyPuzzle';
import { useZenModeStore } from './src/stores/zenModeStore';
import { useChessStore } from './src/stores/chessStore';
import { usePlayerStatsStore } from './src/stores/playerStatsStore';
import { useAIPersonalityStore } from './src/stores/aiPersonalityStore';
import { useIAPStore } from './src/stores/iapStore';
import { usePieceThemeStore } from './src/stores/pieceThemeStore';
import { AIPersonalitySelector } from './src/components/AIPersonalitySelector';
import { getPersonality } from './src/config/personalities';
import { colors } from './src/theme';
import { Chess } from 'chess.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const getPiecesFromFen = (fen: string) => {
  const pieceMap: Record<string, string> = {
    P: 'p', N: 'n', B: 'b', R: 'r', Q: 'q', K: 'k',
    p: 'p', n: 'n', b: 'b', r: 'r', q: 'q', k: 'k',
  };

  const ranks = fen.split(' ')[0].split('/');
  const pieces: { type: string; color: 'white' | 'black'; square: string }[] = [];
  const fileLabels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  ranks.forEach((rankStr, rankIndex) => {
    let fileIndex = 0;
    for (const char of rankStr) {
      if (/\d/.test(char)) {
        fileIndex += parseInt(char, 10);
      } else {
        const file = fileLabels[fileIndex];
        const rankNum = 8 - rankIndex;
        const square = `${file}${rankNum}`;
        const color = char === char.toUpperCase() ? 'white' : 'black';
        pieces.push({ type: pieceMap[char], color, square });
        fileIndex++;
      }
    }
  });

  return pieces;
};

/** Convert a move result from chess.js into a UCI string (e.g. "e2e4", "e1g1"). */
const moveToUci = (from: string, to: string, promotion?: string): string =>
  promotion ? `${from}${to}${promotion}` : `${from}${to}`;

// ---------------------------------------------------------------------------
// GameScreen
// ---------------------------------------------------------------------------

function GameScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  // Normal chess logic
  const { board, move, isGameOver, isCheckmate } = useChessLogic();
  const { isZenMode } = useZenModeStore();
  const resetGame = useChessStore(s => s.resetGame);
  const currentTurn = useChessStore(s => s.game.turn());

  // Player stats
  const { streak, initStats, recordLogin, recordGameResult } = usePlayerStatsStore();

  // IAP + piece themes
  const { init: initIAP, isSupporter, teardown: teardownIAP } = useIAPStore();
  const { initTheme, activeTheme } = usePieceThemeStore();
  const [showThemeSelector, setShowThemeSelector] = useState(false);

  // AI personality
  const { selected: selectedPersonality, initPersonality } = useAIPersonalityStore();
  const [showPersonalitySelector, setShowPersonalitySelector] = useState(false);
  const activePersonality = getPersonality(selectedPersonality);

  // Init stats, login, IAP, themes, and AI personality on mount
  useEffect(() => {
    initStats().then(() => recordLogin());
    initPersonality();
    initIAP();
    initTheme();
    return () => {
      teardownIAP();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track whether we already recorded this game's result (avoid double-counting)
  const gameResultRecorded = useRef(false);

  useEffect(() => {
    if (isGameOver && !gameResultRecorded.current) {
      gameResultRecorded.current = true;
      // Determine outcome from white's perspective (currentTurn flipped after last move)
      // currentTurn is the side whose turn it is — they just got mated / it's their move in a draw
      let outcome: 'win' | 'loss' | 'draw';
      if (isCheckmate) {
        // The side to move is in checkmate → they lost
        outcome = currentTurn === 'w' ? 'loss' : 'win';
      } else {
        outcome = 'draw';
      }
      // Accuracy unknown without engine analysis; pass 0 so it doesn't skew average
      recordGameResult(outcome, 0);
    }
    if (!isGameOver) {
      gameResultRecorded.current = false;
    }
  }, [isGameOver, isCheckmate, currentTurn, recordGameResult]);

  // Puzzle logic
  const {
    isPuzzleMode,
    puzzleFen,
    isSolved,
    recordMove,
    startSolve: _startSolve, // exposed via sheet, not used here directly
    exitPuzzle,
  } = useDailyPuzzle();

  // Panel animation
  const panelHeight = useSharedValue(0);
  const activePanel = useSharedValue<'none' | 'analysis' | 'history'>('none');
  const swipeOffset = useSharedValue(0);

  // ---------------------------------------------------------------------------
  // Determine board state
  // ---------------------------------------------------------------------------

  /**
   * In puzzle mode: show the puzzleFen position.
   * After solve or if no puzzle mode: show normal game board.
   */
  const displayFen = isPuzzleMode && puzzleFen ? puzzleFen : board;
  const pieces = useMemo(() => getPiecesFromFen(displayFen), [displayFen]);

  /**
   * Compute highlight squares for last move in puzzle mode.
   * We derive them from puzzleFen by comparing against the base puzzle FEN
   * (not maintained here — kept simple with empty highlights unless solved).
   */
  const highlightSquares: string[] = useMemo(() => {
    if (!isPuzzleMode || !puzzleFen) return [];
    // We don't track last-move squares in this version; return empty.
    return [];
  }, [isPuzzleMode, puzzleFen]);

  // ---------------------------------------------------------------------------
  // Move handler
  // ---------------------------------------------------------------------------

  const handleMove = useCallback(
    (from: string, to: string, promotion?: string): boolean => {
      if (isPuzzleMode && !isSolved) {
        // In puzzle mode: validate against the correct puzzle move
        const uci = moveToUci(from, to, promotion);
        const correct = recordMove(uci);
        if (correct) {
          // Apply the move visually in the chess store too
          // (puzzleStore has already set isPuzzleMode = false)
          const chess = new Chess(puzzleFen!);
          chess.move({ from, to, promotion: promotion || 'q' });
          resetGame(); // Reset to start position since puzzle is done
          return true;
        }
        // Wrong move — return false so DraggablePiece snaps back
        return false;
      }

      // Normal game move
      return move(from, to, promotion);
    },
    [isPuzzleMode, isSolved, puzzleFen, recordMove, move, resetGame],
  );

  // ---------------------------------------------------------------------------
  // Panel swipe gestures
  // ---------------------------------------------------------------------------

  const handleSwipeUp = useCallback(() => {
    if (isPuzzleMode) return; // disable panel swipe in puzzle mode
    activePanel.value = 'analysis';
    panelHeight.value = withSpring(screenWidth * 0.6, { damping: 15, stiffness: 150 });
  }, [screenWidth, activePanel, panelHeight, isPuzzleMode]);

  const handleSwipeDown = useCallback(() => {
    if (isPuzzleMode) return;
    activePanel.value = 'history';
    panelHeight.value = withSpring(screenWidth * 0.5, { damping: 15, stiffness: 150 });
  }, [screenWidth, activePanel, panelHeight, isPuzzleMode]);

  const closePanel = useCallback(() => {
    activePanel.value = 'none';
    panelHeight.value = withSpring(0, { damping: 15, stiffness: 150 });
  }, [activePanel, panelHeight]);

  const swipeGesture = Gesture.Pan()
    .onUpdate(event => {
      if (event.velocityY < -500 && activePanel.value === 'none') {
        swipeOffset.value = Math.min(0, event.translationY);
      } else if (event.velocityY > 500 && activePanel.value === 'none') {
        swipeOffset.value = Math.max(0, event.translationY);
      } else if (activePanel.value !== 'none') {
        if (event.translationY > 50) {
          swipeOffset.value = event.translationY - 50;
        }
      }
    })
    .onEnd(event => {
      if (activePanel.value === 'none') {
        if (event.velocityY < -500 && Math.abs(event.translationY) > 50) {
          runOnJS(handleSwipeUp)();
        } else if (event.velocityY > 500 && Math.abs(event.translationY) > 50) {
          runOnJS(handleSwipeDown)();
        }
      } else {
        if (event.translationY > 100 || event.velocityY > 500) {
          runOnJS(closePanel)();
        }
      }
      swipeOffset.value = withTiming(0, { duration: 200 });
    });

  const panelAnimatedStyle = useAnimatedStyle(() => ({
    height: panelHeight.value,
    opacity: panelHeight.value > 0 ? 1 : 0,
  }));

  const timerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(isZenMode ? 1 : 1, { duration: 200 }),
    transform: [{ translateY: isZenMode ? 0 : 0 }],
  }));

  // Auto-exit puzzle mode when game is over
  const handleExitPuzzle = useCallback(() => {
    exitPuzzle();
    resetGame();
  }, [exitPuzzle, resetGame]);

  // Exit puzzle mode if normal game is over while in puzzle mode
  React.useEffect(() => {
    if (isGameOver && isPuzzleMode) {
      handleExitPuzzle();
    }
  }, [isGameOver, isPuzzleMode, handleExitPuzzle]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <GestureDetector gesture={swipeGesture}>
        <View style={styles.content}>
          {isZenMode && (
            <Animated.View style={[styles.timerContainer, timerAnimatedStyle]}>
              <Timer />
            </Animated.View>
          )}
          <View style={styles.boardContainer}>
            <GameBoard
              pieces={pieces}
              onMove={handleMove}
              locked={isPuzzleMode && !isSolved}
              highlightSquares={highlightSquares}
              theme={activeTheme}
            />
            {/* Streak flame — top-right corner */}
            <View style={styles.flameBadge} pointerEvents="none">
              <StreakFlame streak={streak} />
            </View>
            {/* Supporter badge — below streak flame */}
            <View style={styles.supporterBadgePos} pointerEvents="none">
              <SupporterBadge visible={isSupporter} />
            </View>
          </View>
        </View>
      </GestureDetector>

      <Animated.View style={[styles.panelContainer, panelAnimatedStyle]}>
        {activePanel.value === 'analysis' && <AnalysisPanel />}
        {activePanel.value === 'history' && <MoveHistoryPanel />}
      </Animated.View>

      {/* Daily Puzzle bottom sheet */}
      <DailyPuzzleSheet />

      {/* AI Personality floating button — top-left */}
      <TouchableOpacity
        style={[
          styles.aiBtn,
          { borderColor: activePersonality.accentColor },
        ]}
        onPress={() => setShowPersonalitySelector(true)}
        activeOpacity={0.8}
      >
        <Text style={styles.aiBtnIcon}>🤖</Text>
        <Text
          style={[styles.aiBtnLabel, { color: activePersonality.accentColor }]}
          numberOfLines={1}
        >
          AI
        </Text>
      </TouchableOpacity>

      {/* Piece theme button — top-left, below AI button */}
      <TouchableOpacity
        style={styles.themeBtn}
        onPress={() => setShowThemeSelector(true)}
        activeOpacity={0.8}
        accessibilityLabel="Change piece theme"
      >
        <Text style={styles.themeBtnIcon}>🎨</Text>
      </TouchableOpacity>

      {/* AI Personality selector modal */}
      <AIPersonalitySelector
        visible={showPersonalitySelector}
        onClose={() => setShowPersonalitySelector(false)}
      />

      {/* Piece theme selector */}
      <PieceThemeSelector
        visible={showThemeSelector}
        onClose={() => setShowThemeSelector(false)}
      />

      {/* Support button — bottom-left, transparent */}
      <SupportButton />
    </View>
  );
}

// ---------------------------------------------------------------------------
// App root
// ---------------------------------------------------------------------------

function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <GameScreen />
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: colors.background.cream,
  },
  content: { flex: 1 },
  timerContainer: {
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  boardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  flameBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    alignItems: 'center',
  },
  aiBtn: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 2,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.background.cream,
    shadowColor: colors.border.slate,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  aiBtnIcon: {
    fontSize: 16,
  },
  aiBtnLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  panelContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background.cream,
    borderTopWidth: 2,
    borderTopColor: colors.border.slate,
  },
  // Supporter badge — below streak flame (top-right)
  supporterBadgePos: {
    position: 'absolute',
    top: 50,
    right: 12,
    zIndex: 10,
  },
  // Piece theme button — below AI button (top-left)
  themeBtn: {
    position: 'absolute',
    top: 62,
    left: 12,
    zIndex: 10,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.background.cream,
    shadowColor: colors.border.slate,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 5,
  },
  themeBtnIcon: {
    fontSize: 16,
  },
});

export default App;
