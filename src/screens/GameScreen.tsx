import React, { useCallback, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector, Gesture, TouchableOpacity } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, runOnJS } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GameBoard } from '../components/GameBoard';
import { Timer } from '../components/Timer';
import { MoveHistoryPanel } from '../components/MoveHistoryPanel';
import { AnalysisPanel } from '../components/AnalysisPanel';
import { CapturedPieces } from '../components/CapturedPieces';
import { useChessLogic } from '../hooks/useChessLogic';
import { useDailyPuzzle } from '../hooks/useDailyPuzzle';
import { useZenModeStore } from '../stores/zenModeStore';
import { useChessStore } from '../stores/chessStore';
import { usePlayerStatsStore } from '../stores/playerStatsStore';
import { usePieceThemeStore } from '../stores/pieceThemeStore';
import { useUiThemeStore } from '../stores/uiThemeStore';
import { useAppFlowStore } from '../stores/appFlowStore';
import { useMatchSetupStore } from '../stores/matchSetupStore';
import { colors, spacing, borderRadius, shadows, minTouchSize } from '../theme';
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
      if (!isNaN(parseInt(char, 10))) {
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

const moveToUci = (from: string, to: string, promotion?: string): string =>
  promotion ? `${from}${to}${promotion}` : `${from}${to}`;

// ---------------------------------------------------------------------------
// GameScreen
// ---------------------------------------------------------------------------

export const GameScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const setScreen = useAppFlowStore(s => s.setScreen);
  const whitePlayerName = useMatchSetupStore(s => s.whitePlayerName);
  const blackPlayerName = useMatchSetupStore(s => s.blackPlayerName);

  // Normal chess logic
  const { board, move, isGameOver, isCheckmate } = useChessLogic();
  const { isZenMode } = useZenModeStore();
  const resetGame = useChessStore(s => s.resetGame);
  const currentTurn = useChessStore(s => s.game.turn());
  const chessGame = useChessStore(s => s.game);
  const capturedPieces = useChessStore(s => s.capturedPieces);

  // UI theme mapping
  const uiTheme = useUiThemeStore(s => s.theme);
  const activeTheme = usePieceThemeStore(s => s.activeTheme);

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
  const { recordGameResult } = usePlayerStatsStore();
  const gameResultRecorded = useRef(false);

  useEffect(() => {
    if (isGameOver && !gameResultRecorded.current) {
      gameResultRecorded.current = true;
      let outcome: 'win' | 'loss' | 'draw';
      if (isCheckmate) {
        outcome = currentTurn === 'w' ? 'loss' : 'win';
      } else {
        outcome = 'draw';
      }
      recordGameResult(outcome, 0);
      
      // Delay transitioning to result screen to let user see the final board state
      setTimeout(() => {
        setScreen('result');
      }, 1500);
    }
    if (!isGameOver) {
      gameResultRecorded.current = false;
    }
  }, [isGameOver, isCheckmate, currentTurn, recordGameResult, setScreen]);

  // Puzzle logic
  const { isPuzzleMode, puzzleFen, isSolved, recordMove } = useDailyPuzzle();

  // ---------------------------------------------------------------------------
  // Determine board state
  // ---------------------------------------------------------------------------

  const displayFen = isPuzzleMode && puzzleFen ? puzzleFen : board;
  const pieces = React.useMemo(() => getPiecesFromFen(displayFen), [displayFen]);

  const highlightSquares: string[] = React.useMemo(() => {
    return [];
  }, [isPuzzleMode, puzzleFen]);

  // ---------------------------------------------------------------------------
  // Move handler
  // ---------------------------------------------------------------------------

  const handleMove = useCallback(
    (from: string, to: string, promotion?: string): boolean => {
      if (isPuzzleMode && !isSolved) {
        const uci = moveToUci(from, to, promotion);
        const correct = recordMove(uci);
        if (correct) {
          const chess = new Chess(puzzleFen!);
          chess.move({ from, to, promotion: promotion || 'q' });
          setTimeout(() => {
            resetGame();
            setScreen('home'); // Send them back to home after solving puzzle
          }, 1500);
          return true;
        }
        return false;
      }
      return move(from, to, promotion);
    },
    [isPuzzleMode, isSolved, puzzleFen, recordMove, move, resetGame, setScreen],
  );

  // ---------------------------------------------------------------------------
  // Panel swipe gestures
  // ---------------------------------------------------------------------------

  const panelHeight = useSharedValue(0);
  const activePanel = useSharedValue<'none' | 'analysis' | 'history'>('none');
  const swipeOffset = useSharedValue(0);

  const handleSwipeUp = useCallback(() => {
    if (isPuzzleMode) return;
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

  const turnColorLabel = currentTurn === 'w' ? 'White' : 'Black';
  const currentPlayerName = currentTurn === 'w' ? whitePlayerName : blackPlayerName;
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

          {/* ── In-Game Header ── */}
          <View style={[styles.header, {
            backgroundColor: uiTheme.bgElevated,
            borderBottomColor: uiTheme.border,
          }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.turnDot, { backgroundColor: turnColor, borderColor: uiTheme.border }]} />
              <Text style={[styles.appSubtitle, { color: uiTheme.text }]}>
                {isGameOver
                  ? (isCheckmate ? '♔ Checkmate!' : '½ Draw')
                  : `${currentPlayerName} (${turnColorLabel}) to move`}
              </Text>
            </View>

            <View style={styles.headerRight}>
              <TouchableOpacity
                style={[styles.actionBtn, { borderColor: uiTheme.border }]}
                onPress={() => setScreen('home')}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={[styles.actionBtnText, { color: uiTheme.textMuted }]}>Resign</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Board ── */}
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

          {/* ── Bottom toolbar ── */}
          <View style={[styles.toolbar, { paddingBottom: Math.max(spacing.md, insets.bottom), borderTopColor: uiTheme.border, backgroundColor: uiTheme.bgElevated }]}>
            <TouchableOpacity
              style={[styles.toolbarBtn, { borderColor: uiTheme.border, backgroundColor: uiTheme.card }]}
              onPress={handleSwipeUp}
              activeOpacity={0.7}
            >
              <Text style={styles.toolbarBtnIcon}>💬</Text>
              <Text style={[styles.toolbarBtnLabel, { color: uiTheme.textMuted }]}>Analysis</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toolbarBtn, { borderColor: uiTheme.border, backgroundColor: uiTheme.card }]}
              onPress={handleSwipeDown}
              activeOpacity={0.7}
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

    </View>
  );
};

const styles = StyleSheet.create({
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
  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  appSubtitle: {
    fontSize: 15,
    fontWeight: '600',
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
  actionBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: borderRadius.sm,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  // Board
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
  // Toolbar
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
  // Panel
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
