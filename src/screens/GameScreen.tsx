import React, { useCallback, useRef, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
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
import { colors, spacing, borderRadius, shadows } from '../theme';
import { Chess } from 'chess.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const getPiecesFromFen = (fen: string) => {
  const pieceMap: Record<string, string> = {
    P: 'p',
    N: 'n',
    B: 'b',
    R: 'r',
    Q: 'q',
    K: 'k',
    p: 'p',
    n: 'n',
    b: 'b',
    r: 'r',
    q: 'q',
    k: 'k',
  };
  const ranks = fen.split(' ')[0].split('/');
  const pieces: { type: string; color: 'white' | 'black'; square: string }[] =
    [];
  const fileLabels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  ranks.forEach((rankStr, rankIndex) => {
    let fileIndex = 0;
    for (const char of rankStr) {
      if (!isNaN(parseInt(char, 10))) {
        fileIndex += parseInt(char, 10);
      } else {
        const square = `${fileLabels[fileIndex]}${8 - rankIndex}`;
        pieces.push({
          type: pieceMap[char],
          color: char === char.toUpperCase() ? 'white' : 'black',
          square,
        });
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
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  // Detect orientation — recalculated automatically on rotation via useWindowDimensions
  const isLandscape = screenWidth > screenHeight;

  const setScreen = useAppFlowStore(s => s.setScreen);
  const whitePlayerName = useMatchSetupStore(s => s.whitePlayerName);
  const blackPlayerName = useMatchSetupStore(s => s.blackPlayerName);

  const { board, move, isGameOver, isCheckmate } = useChessLogic();
  const { isZenMode } = useZenModeStore();
  const {
    startTimer,
    stopTimer,
    switchTurn,
    resetTimer,
    isTimerRunning,
  } = useZenModeStore();
  const resetGame = useChessStore(s => s.resetGame);
  const currentTurn = useChessStore(s => s.game.turn());
  const chessGame = useChessStore(s => s.game);
  const capturedPieces = useChessStore(s => s.capturedPieces);
  const undo = useChessStore(s => s.undo);
  const redo = useChessStore(s => s.redo);
  const canUndo = useChessStore(s => s.canUndo);
  const canRedo = useChessStore(s => s.canRedo);
  const offerDraw = useChessStore(s => s.offerDraw);
  const isDrawOffered = useChessStore(s => s.isDrawOffered);
  const acceptDraw = useChessStore(s => s.acceptDraw);
  const declineDraw = useChessStore(s => s.declineDraw);

  const uiTheme = useUiThemeStore(s => s.theme);
  const activeTheme = usePieceThemeStore(s => s.activeTheme);

  const getLegalMoves = useCallback(
    (square: string): string[] => {
      try {
        return chessGame
          .moves({ square: square as any, verbose: true })
          .map((m: any) => m.to);
      } catch {
        return [];
      }
    },
    [chessGame],
  );

  const { recordGameResult } = usePlayerStatsStore();
  const gameResultRecorded = useRef(false);

  useEffect(() => {
    if (isGameOver && !gameResultRecorded.current) {
      gameResultRecorded.current = true;
      let outcome: 'win' | 'loss' | 'draw' = 'draw';
      if (isCheckmate) outcome = currentTurn === 'w' ? 'loss' : 'win';
      recordGameResult(outcome, 0);

      // Stop timer when game ends
      if (isZenMode) {
        stopTimer();
      }

      setTimeout(() => setScreen('result'), 1500);
    }
    if (!isGameOver) gameResultRecorded.current = false;
  }, [
    isGameOver,
    isCheckmate,
    currentTurn,
    recordGameResult,
    setScreen,
    isZenMode,
    stopTimer,
  ]);

  const { isPuzzleMode, puzzleFen, isSolved, recordMove } = useDailyPuzzle();

  const displayFen = isPuzzleMode && puzzleFen ? puzzleFen : board;
  const pieces = React.useMemo(
    () => getPiecesFromFen(displayFen),
    [displayFen],
  );
  const highlightSquares: string[] = React.useMemo(() => [], []);

  // Check state
  const isInCheck = useChessStore(s => s.isCheck);
  const checkSquare = React.useMemo(() => {
    if (!isInCheck) return undefined;
    try {
      const kingSquare = chessGame
        .board()
        .flat()
        .find(
          p => p?.type === 'k' && p.color === (currentTurn === 'w' ? 'w' : 'b'),
        );
      return kingSquare?.square;
    } catch {
      return undefined;
    }
  }, [chessGame, isInCheck, currentTurn]);

  // Game phase indicator (opening/middlegame/endgame)
  const gamePhase = React.useMemo(() => {
    const historyLength = chessGame.history().length;
    if (historyLength < 10) return 'Opening';

    const fen = chessGame.fen();
    const piecePositions = fen.split(' ')[0];
    const totalPieces = (piecePositions.match(/[pnbrqkPNBRQK]/g) || []).length;

    if (totalPieces <= 20) return 'Endgame';
    return 'Middlegame';
  }, [chessGame]);

  // Castling squares
  const castlingSquares = React.useMemo(() => {
    const squares: string[] = [];
    const game = chessGame;
    if (game.isCheckmate() || game.isGameOver()) return squares;

    const turn = game.turn();
    const fen = game.fen();
    const castlingPart = fen.split(' ')[2];

    if (turn === 'w' && castlingPart.includes('K')) {
      squares.push('g1', 'f1');
    }
    if (turn === 'w' && castlingPart.includes('Q')) {
      squares.push('c1', 'd1');
    }
    if (turn === 'b' && castlingPart.includes('k')) {
      squares.push('g8', 'f8');
    }
    if (turn === 'b' && castlingPart.includes('q')) {
      squares.push('c8', 'd8');
    }
    return squares;
  }, [chessGame]);

  // En passant square
  const enPassantSquare = React.useMemo(() => {
    const fen = chessGame.fen();
    const parts = fen.split(' ');
    const ep = parts[3];
    return ep !== '-' ? ep : undefined;
  }, [chessGame]);

  // Promotion state
  const [promotionSquare, setPromotionSquare] = React.useState<{
    from: string;
    to: string;
  } | null>(null);

  const handlePromotion = (from: string, to: string, promotion: string) => {
    move(from, to, promotion);
    setPromotionSquare(null);
  };

  // Check if a move would be a promotion
  const checkPromotion = (from: string, to: string): boolean => {
    try {
      const moves = chessGame.moves({ square: from as any, verbose: true });
      const moveObj = moves.find(
        (m: any) => m.to === to && m.flags.includes('p'),
      );
      return !!moveObj;
    } catch {
      return false;
    }
  };

  const handleMove = useCallback(
    (from: string, to: string, promotion?: string): boolean => {
      if (isPuzzleMode && !isSolved) {
        const correct = recordMove(moveToUci(from, to, promotion));
        if (correct) {
          setTimeout(() => {
            resetGame();
            setScreen('home');
          }, 1500);
          return true;
        }
        return false;
      }

      // Check if this is a promotion move
      if (!promotion) {
        try {
          const moves = chessGame.moves({ square: from as any, verbose: true });
          const promoMove = moves.find(
            (m: any) => m.to === to && m.flags.includes('p'),
          );
          if (promoMove) {
            setPromotionSquare({ from, to });
            return true;
          }
        } catch {}
      }

      const success = move(from, to, promotion);

      // Start/switch timer after successful move
      if (success && isZenMode && !isGameOver) {
        const previousTurn = currentTurn;
        setTimeout(() => {
          switchTurn(previousTurn);
        }, 100);
      }

      return success;
    },
    [
      isPuzzleMode,
      isSolved,
      puzzleFen,
      recordMove,
      move,
      resetGame,
      setScreen,
      chessGame,
      isZenMode,
      isGameOver,
      currentTurn,
      switchTurn,
    ],
  );

  // ---------------------------------------------------------------------------
  // Panel state
  // ---------------------------------------------------------------------------

  // Panel height adapts to orientation
  const panelTargetHeight = isLandscape
    ? screenHeight * 0.75
    : screenWidth * 0.65;

  const panelHeight = useSharedValue(0);
  const activePanel = useSharedValue<'none' | 'analysis' | 'history'>('none');
  const [activePanelState, setActivePanelState] = useState<
    'none' | 'analysis' | 'history'
  >('none');

  const openPanel = useCallback(
    (type: 'analysis' | 'history') => {
      if (isPuzzleMode) return;
      activePanel.value = type;
      setActivePanelState(type);
      panelHeight.value = withSpring(panelTargetHeight, {
        damping: 15,
        stiffness: 150,
      });
    },
    [panelTargetHeight, activePanel, panelHeight, isPuzzleMode],
  );

  const closePanel = useCallback(() => {
    activePanel.value = 'none';
    panelHeight.value = withSpring(0, { damping: 15, stiffness: 150 });
    // Delay unmounting so close animation finishes
    setTimeout(() => setActivePanelState('none'), 300);
  }, [activePanel, panelHeight]);

  // Swipe on the main content to open/close panel
  const swipeGesture = Gesture.Pan()
    .minDistance(30)
    .onEnd(event => {
      if (activePanel.value === 'none') {
        if (event.velocityY < -500 && Math.abs(event.translationY) > 50) {
          // runOnJS(openPanel)('analysis');
        } else if (event.velocityY > 500 && Math.abs(event.translationY) > 50) {
          runOnJS(openPanel)('history');
        }
      } else if (event.translationY > 100 || event.velocityY > 500) {
        runOnJS(closePanel)();
      }
    });

  // Tap backdrop to close panel
  const backdropTapGesture = Gesture.Tap().onEnd(() => {
    'worklet';
    if (activePanel.value !== 'none') runOnJS(closePanel)();
  });

  const panelAnimatedStyle = useAnimatedStyle(() => ({
    height: panelHeight.value,
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => {
    const rawOpacity = (panelHeight.value / panelTargetHeight) * 0.45;
    return {
      opacity: Math.min(Math.max(rawOpacity, 0), 0.45),
    };
  });

  // ---------------------------------------------------------------------------
  // Board sizing — constrained by both dimensions for correct rotation behaviour
  // ---------------------------------------------------------------------------

  const safeWidth = screenWidth - insets.left - insets.right;
  const safeHeight = screenHeight - insets.top - insets.bottom;

  // In landscape: board is limited by height. In portrait: limited by width.
  const boardSize = isLandscape
    ? Math.min(safeHeight - 32, safeWidth * 0.55, 640)
    : Math.min(safeWidth, 640);

  // ---------------------------------------------------------------------------
  // Derived UI values
  // ---------------------------------------------------------------------------

  const turnColorLabel = currentTurn === 'w' ? 'White' : 'Black';
  const currentPlayerName =
    currentTurn === 'w' ? whitePlayerName : blackPlayerName;
  const avatarLetter = (currentPlayerName || 'A').charAt(0).toUpperCase();

  // ---------------------------------------------------------------------------
  // Sub-views (shared between portrait/landscape)
  // ---------------------------------------------------------------------------

  const headerCard = (
    <View
      style={[
        styles.headerCard,
        {
          backgroundColor: uiTheme.bgElevated,
          borderColor: uiTheme.border,
          marginHorizontal: isLandscape ? spacing.sm : spacing.lg,
        },
      ]}
    >
      <View style={styles.headerLeft}>
        <View style={[styles.avatarCircle, { backgroundColor: '#CDA882' }]}>
          <Text style={styles.avatarText}>{avatarLetter}</Text>
          <View
            style={[
              styles.turnDotAbsolute,
              { backgroundColor: uiTheme.bgElevated },
            ]}
          />
        </View>
        <View style={styles.headerTextStack}>
          <Text style={[styles.playerNameText, { color: uiTheme.text }]}>
            {currentPlayerName} ({turnColorLabel})
          </Text>
          <View style={styles.headerBottomRow}>
            <Text style={[styles.toMoveText, { color: uiTheme.text }]}>
              {isGameOver ? (isCheckmate ? 'Checkmate!' : '+ Draw') : 'to move'}
            </Text>
            {!isGameOver && (
              <View style={styles.phaseBadge}>
                <Text style={styles.phaseText}>{gamePhase}</Text>
              </View>
            )}
          </View>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.actionBtn, { borderColor: '#E5989B' }]}
        onPress={() => setScreen('home')}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Text style={[styles.actionBtnIcon, { color: '#E5989B' }]}>⚑</Text>
        <Text style={[styles.actionBtnText, { color: '#E5989B' }]}>Resign</Text>
      </TouchableOpacity>
    </View>
  );

  const boardView = (
    <View style={[styles.boardContainer, { backgroundColor: uiTheme.bg }]}>
      <View
        style={[
          styles.boardShell,
          { ...shadows.board, width: boardSize, height: boardSize },
        ]}
      >
        <GameBoard
          pieces={pieces}
          onMove={handleMove}
          locked={isPuzzleMode && !isSolved}
          highlightSquares={highlightSquares}
          theme={activeTheme}
          getLegalMoves={getLegalMoves}
          currentTurn={currentTurn}
          isInCheck={isInCheck}
          checkSquare={checkSquare}
          castlingSquares={castlingSquares}
          enPassantSquare={enPassantSquare}
          promotionSquare={promotionSquare}
          onPromotion={handlePromotion}
        />
      </View>
    </View>
  );

  const toolbar = (
    <View
      style={[
        styles.toolbar,
        {
          paddingBottom: isLandscape
            ? Math.max(spacing.md, insets.bottom)
            : Math.max(spacing.lg, insets.bottom + spacing.sm),
          paddingRight: isLandscape
            ? Math.max(spacing.lg, insets.right + spacing.sm)
            : spacing.base,
        },
      ]}
    >
      <TouchableOpacity
        style={[
          styles.toolbarIconBtn,
          { backgroundColor: uiTheme.bgElevated },
          !canUndo() && { opacity: 0.5 },
        ]}
        onPress={() => undo()}
        disabled={!canUndo() || isPuzzleMode}
        activeOpacity={0.8}
      >
        <Text style={[styles.toolbarBtnIcon, { color: uiTheme.text }]}>↩</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.toolbarIconBtn,
          { backgroundColor: uiTheme.bgElevated },
          !canRedo() && { opacity: 0.5 },
        ]}
        onPress={() => redo()}
        disabled={!canRedo() || isPuzzleMode}
        activeOpacity={0.8}
      >
        <Text style={[styles.toolbarBtnIcon, { color: uiTheme.text }]}>↪</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.toolbarIconBtn,
          { backgroundColor: uiTheme.bgElevated },
        ]}
        onPress={() => openPanel('history')}
        activeOpacity={0.8}
      >
        <Text style={[styles.toolbarBtnIcon, { color: uiTheme.text }]}>📜</Text>
      </TouchableOpacity>

      {!isPuzzleMode && !isGameOver && (
        <TouchableOpacity
          style={[
            styles.toolbarIconBtn,
            styles.drawBtnDynamic,
            { backgroundColor: uiTheme.bgElevated },
          ]}
          onPress={() => offerDraw()}
          activeOpacity={0.8}
        >
          <Text style={[styles.toolbarBtnIcon, { color: uiTheme.text }]}>🤝</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <View style={[styles.container, { backgroundColor: uiTheme.bg }]}>
      <GestureDetector gesture={swipeGesture}>
        <View
          style={[
            styles.content,
            isLandscape
              ? {
                  flexDirection: 'row',
                  paddingTop: insets.top,
                  paddingLeft: insets.left,
                }
              : {
                  flexDirection: 'column',
                  paddingTop: insets.top,
                },
          ]}
        >
          {isZenMode && (
            <View style={styles.timerContainer}>
              <Timer />
            </View>
          )}

          {isLandscape ? (
            // ── Landscape: board left, controls stacked right ─────────────
            <>
              <View style={styles.landscapeLeft}>
                <CapturedPieces capturedPieces={capturedPieces} />
                {boardView}
              </View>
              <View style={styles.landscapeRight}>
                {headerCard}
                <View style={{ flex: 1 }} />
                {toolbar}
              </View>
            </>
          ) : (
            // ── Portrait: full-width vertical stack ───────────────────────
            <>
              {headerCard}
              <CapturedPieces capturedPieces={capturedPieces} />
              {boardView}
              {toolbar}
            </>
          )}
        </View>
      </GestureDetector>

      {/* 
        Backdrop — rendered above main content but below the panel.
        Tap it to dismiss the panel.
      */}
      <GestureDetector gesture={backdropTapGesture}>
        <Animated.View
          pointerEvents={activePanelState !== 'none' ? 'auto' : 'none'}
          style={[
            StyleSheet.absoluteFillObject,
            styles.backdrop,
            backdropAnimatedStyle,
          ]}
        />
      </GestureDetector>

      {/*
        Bottom-sheet panel — rendered at root level so it always slides up
        from the true bottom of the screen, regardless of layout orientation.
        Safe-area padding applied here so content isn't clipped by the home bar.
      */}
      <Animated.View
        style={[
          styles.panelContainer,
          {
            backgroundColor: uiTheme.bgElevated,
            borderTopColor: uiTheme.border,
            paddingLeft: insets.left,
            paddingRight: insets.right,
            paddingBottom: insets.bottom,
          },
          panelAnimatedStyle,
        ]}
      >
        {/* {activePanelState === 'analysis' && <AnalysisPanel />} */}
        {activePanelState === 'history' && <MoveHistoryPanel />}
      </Animated.View>

      {/* Draw Offer Dialog */}
      {isDrawOffered() && !isGameOver && (
        <View style={styles.drawDialogOverlay}>
          <View
            style={[styles.drawDialog, { backgroundColor: uiTheme.bgElevated }]}
          >
            <Text style={[styles.drawDialogTitle, { color: uiTheme.text }]}>
              Draw Offered
            </Text>
            <Text style={[styles.drawDialogText, { color: uiTheme.textMuted }]}>
              Your opponent is offering a draw
            </Text>
            <View style={styles.drawDialogButtons}>
              <TouchableOpacity
                style={[
                  styles.drawDialogBtn,
                  styles.declineBtn,
                  { borderColor: uiTheme.border },
                ]}
                onPress={() => declineDraw()}
              >
                <Text
                  style={[styles.drawDialogBtnText, { color: uiTheme.text }]}
                >
                  Decline
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.drawDialogBtn, styles.acceptBtn]}
                onPress={() => {
                  if (acceptDraw()) {
                    setTimeout(() => setScreen('result'), 1500);
                  }
                }}
              >
                <Text style={[styles.drawDialogBtnText, { color: '#FFFFFF' }]}>
                  Accept
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  timerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius['2xl'],
    borderWidth: 1,
    ...shadows.soft,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  turnDotAbsolute: {
    position: 'absolute',
    left: -8,
    top: '50%',
    marginTop: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#D3D3D3',
  },
  headerTextStack: {
    justifyContent: 'center',
  },
  playerNameText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  toMoveText: {
    fontSize: 14,
    fontWeight: '500',
  },
  headerBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 2,
  },
  phaseBadge: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 6,
  },
  phaseText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4F46E5',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderRadius: 999,
  },
  actionBtnIcon: { fontSize: 14 },
  actionBtnText: { fontSize: 14, fontWeight: '700' },

  // ── Board ────────────────────────────────────────────────────────────────────
  boardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  boardShell: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  // ── Toolbar ──────────────────────────────────────────────────────────────────
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
  },
  toolbarIconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 52,
    height: 52,
    borderRadius: 26,
    ...shadows.soft,
  },
  toolbarBtnIcon: { fontSize: 22 },
  disabledIcon: { opacity: 0.35 },
  drawBtnDynamic: {
    borderWidth: 2,
    borderColor: '#A78BFA',
  },

  // ── Landscape split ──────────────────────────────────────────────────────────
  landscapeLeft: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  landscapeRight: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },

  // ── Bottom sheet ─────────────────────────────────────────────────────────────
  panelContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
    overflow: 'hidden',
    // Ensure panel always renders above game content and backdrop
    zIndex: 20,
  },

  // ── Backdrop ─────────────────────────────────────────────────────────────────
  backdrop: {
    backgroundColor: '#000000',
    zIndex: 10,
  },

  // ── Draw Dialog ─────────────────────────────────────────────────────────────
  drawDialogOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    zIndex: 100,
  },
  drawDialog: {
    width: '85%',
    maxWidth: 340,
    padding: spacing.xl,
    borderRadius: borderRadius['2xl'],
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    ...shadows.lg,
  },
  drawDialogTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: spacing.xs,
    letterSpacing: 0.3,
  },
  drawDialogText: {
    fontSize: 15,
    marginBottom: spacing.xl,
    textAlign: 'center',
    lineHeight: 22,
  },
  drawDialogButtons: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
  drawDialogBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    backgroundColor: 'rgba(150, 150, 150, 0.15)',
  },
  acceptBtn: {
    backgroundColor: '#10B981',
    ...shadows.soft,
  },
  drawDialogBtnText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
