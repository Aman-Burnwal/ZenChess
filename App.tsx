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
import { CapturedPieces } from './src/components/CapturedPieces';
import { getPersonality } from './src/config/personalities';
import { UI_THEMES, colors, spacing, borderRadius, shadows, minTouchSize, hitSlop } from './src/theme';
import { useUiThemeStore } from './src/stores/uiThemeStore';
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
  const chessGame = useChessStore(s => s.game);
  const capturedPieces = useChessStore(s => s.capturedPieces);

  /** Compute legal destination squares for a given source square */
  const getLegalMoves = useCallback(
    (square: string): string[] => {
      try {
        const moves = chessGame.moves({ square: square as any, verbose: true });
        return moves.map((m: any) => m.to);
      } catch {
        return [];
      }
    },
    [chessGame],
  );

  // Player stats
  const { streak, initStats, recordLogin, recordGameResult } = usePlayerStatsStore();

  // UI theme
  const { theme: uiTheme, themeId: uiThemeId, setTheme: setUiTheme, loadSavedTheme } = useUiThemeStore();

  // Sync UI theme → piece theme so board colors stay in sync
  const { initTheme, activeTheme, setTheme: selectPieceTheme } = usePieceThemeStore();
  const [showThemeSelector, setShowThemeSelector] = useState(false);

  // IAP
  const { init: initIAP, isSupporter, teardown: teardownIAP } = useIAPStore();

  // New Game double-tap guard
  const [isResetting, setIsResetting] = useState(false);

  const handleNewGame = useCallback(() => {
    if (isResetting) return;
    setIsResetting(true);
    resetGame();
    gameResultRecorded.current = false;
    setTimeout(() => setIsResetting(false), 800);
  }, [isResetting, resetGame]);

  // Load saved UI theme on mount and sync with piece theme
  useEffect(() => {
    loadSavedTheme();
  }, [loadSavedTheme]);

  const handleThemeChange = useCallback((id: string) => {
    setUiTheme(id);
    // Sync board square colors via piece theme store
    selectPieceTheme(id);
  }, [setUiTheme, selectPieceTheme]);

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
    .minDistance(30)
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

  const turnLabel = currentTurn === 'w' ? 'White' : 'Black';
  const turnColor = currentTurn === 'w' ? uiTheme.boardLight : uiTheme.text;

  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: uiTheme.bg }]}>
      <GestureDetector gesture={swipeGesture}>
        <View style={styles.content}>
          {isZenMode && (
            <Animated.View style={[styles.timerContainer, timerAnimatedStyle]}>
              <Timer />
            </Animated.View>
          )}

          {/* ── Unified Header ─────────────────────────────── */}
          <View style={[styles.header, {
            backgroundColor: uiTheme.bgElevated,
            borderBottomColor: uiTheme.border,
            paddingBottom: spacing.md,
          }]}>
            {/* Left: App title + subtitle */}
            <View style={styles.headerLeft}>
              <Text style={[styles.appTitle, { color: uiTheme.text }]}>ZenChess</Text>
              <Text style={[styles.appSubtitle, { color: uiTheme.textMuted }]}>
                {isGameOver
                  ? (isCheckmate ? '♔ Checkmate!' : '½ Draw')
                  : `${turnLabel} to move`}
              </Text>
            </View>

            {/* Center: turn indicator dot */}
            <View style={[styles.turnDot, { backgroundColor: turnColor, borderColor: uiTheme.border }]} />

            {/* Right: theme selector + New Game */}
            <View style={styles.headerRight}>
              {/* Segmented theme control */}
              <View style={[styles.segmented, { backgroundColor: uiTheme.card, borderColor: uiTheme.border }]}>
                {UI_THEMES.map((t, index) => {
                  const isFirst = index === 0;
                  const isLast = index === UI_THEMES.length - 1;
                  const tapGesture = Gesture.Tap().onEnd(() => {
                    'worklet';
                    runOnJS(handleThemeChange)(t.id);
                  });

                  return (
                    <GestureDetector key={t.id} gesture={tapGesture}>
                      <View
                        style={[
                          styles.segment,
                          uiThemeId === t.id && { backgroundColor: uiTheme.accent },
                          isFirst && { borderTopLeftRadius: borderRadius.sm, borderBottomLeftRadius: borderRadius.sm },
                          isLast && { borderTopRightRadius: borderRadius.sm, borderBottomRightRadius: borderRadius.sm },
                        ]}
                        accessibilityLabel={`${t.label} theme`}
                      >
                        <Text style={styles.segmentEmoji}>{t.emoji}</Text>
                      </View>
                    </GestureDetector>
                  );
                })}
              </View>

              {/* New Game button */}
              <TouchableOpacity
                style={[
                  styles.newGameBtn,
                  { backgroundColor: uiTheme.buttonBg },
                  isResetting && { opacity: 0.5 },
                ]}
                onPress={handleNewGame}
                activeOpacity={0.8}
                disabled={isResetting}
                accessibilityLabel="New Game"
              >
                <Text style={[styles.newGameBtnText, { color: uiTheme.buttonText }]}>New</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Game Over Banner ────────────────────────────── */}
          {isGameOver && (
            <Animated.View style={[styles.gameOverBanner, { backgroundColor: uiTheme.warning, borderColor: uiTheme.border }]}>
              <Text style={[styles.gameOverText, { color: uiTheme.text }]}>
                {isCheckmate ? '♔ Checkmate!' : '½ Draw'}
              </Text>
            </Animated.View>
          )}

          {/* ── Board ───────────────────────────────────────── */}
          <CapturedPieces capturedPieces={capturedPieces} />
          <View style={[styles.boardContainer, { backgroundColor: uiTheme.bg }]}>
            <View style={[styles.boardShell, {
              borderColor: uiTheme.border,
              backgroundColor: uiTheme.card,
              ...shadows.board,
            }]}>
              <GameBoard
                pieces={pieces}
                onMove={handleMove}
                locked={isPuzzleMode && !isSolved}
                highlightSquares={highlightSquares}
                theme={activeTheme}
                getLegalMoves={getLegalMoves}
                currentTurn={currentTurn}
              />
            </View>
          </View>

          {/* ── Bottom toolbar ──────────────────────────────── */}
          <View style={[styles.toolbar, { paddingBottom: Math.max(spacing.md, insets.bottom), borderTopColor: uiTheme.border, backgroundColor: uiTheme.bgElevated }]}>
            <TouchableOpacity
              style={[styles.toolbarBtn, { borderColor: activePersonality.accentColor, backgroundColor: uiTheme.card }]}
              onPress={() => setShowPersonalitySelector(true)}
              activeOpacity={0.7}
              hitSlop={hitSlop}
            >
              <Text style={styles.toolbarBtnIcon}>🤖</Text>
              <Text style={[styles.toolbarBtnLabel, { color: activePersonality.accentColor }]} numberOfLines={1}>
                {activePersonality.title}
              </Text>
            </TouchableOpacity>

            {/* Panel affordance */}
            <TouchableOpacity
              style={[styles.toolbarBtn, { borderColor: uiTheme.border, backgroundColor: uiTheme.card }]}
              onPress={handleSwipeUp}
              activeOpacity={0.7}
              accessibilityLabel="Open analysis panel"
            >
              <Text style={styles.toolbarBtnIcon}>💬</Text>
              <Text style={[styles.toolbarBtnLabel, { color: uiTheme.textMuted }]}>Analysis</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toolbarBtn, { borderColor: uiTheme.border, backgroundColor: uiTheme.card }]}
              onPress={handleSwipeDown}
              activeOpacity={0.7}
              accessibilityLabel="Open move history"
            >
              <Text style={styles.toolbarBtnIcon}>📋</Text>
              <Text style={[styles.toolbarBtnLabel, { color: uiTheme.textMuted }]}>Moves</Text>
            </TouchableOpacity>
          </View>
        </View>
      </GestureDetector>

      <Animated.View style={[styles.panelContainer, panelAnimatedStyle]}>
        {activePanel.value === 'analysis' && <AnalysisPanel />}
        {activePanel.value === 'history' && <MoveHistoryPanel />}
      </Animated.View>

      {/* Daily Puzzle bottom sheet */}
      <DailyPuzzleSheet />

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
  },
  content: {
    flex: 1,
  },
  timerContainer: {
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },

  // ─── Unified header ──────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    borderBottomWidth: 1,
    minHeight: 60,
    gap: spacing.sm,
  },
  headerLeft: {
    flex: 1,
    justifyContent: 'center',
  },
  appTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  appSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 1,
    letterSpacing: 0.1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  turnDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },

  // ─── Segmented theme control ─────────────────────────
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    height: 34,
  },
  segment: {
    width: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  segmentEmoji: {
    fontSize: 16,
  },

  // ─── New Game button ─────────────────────────────────
  newGameBtn: {
    height: 40,
    paddingHorizontal: spacing.base,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newGameBtnText: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },

  // ─── Game Over Banner ────────────────────────────────
  gameOverBanner: {
    marginHorizontal: spacing.base,
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  gameOverText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // ─── Board ───────────────────────────────────────────
  boardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  boardShell: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 640,
    width: '100%',
  },

  // ─── Bottom toolbar ──────────────────────────────────
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.base,
    borderTopWidth: 1,
  },
  toolbarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1.5,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    minHeight: minTouchSize,
    ...shadows.soft,
  },
  toolbarBtnIcon: {
    fontSize: 15,
  },
  toolbarBtnLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
  },

  // ─── Panel ───────────────────────────────────────────
  panelContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background.cream,
    borderTopWidth: 1,
    borderTopColor: colors.border.cream,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
    overflow: 'hidden',
  },
});

export default App;
