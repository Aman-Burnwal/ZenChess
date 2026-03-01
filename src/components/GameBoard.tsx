import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  View,
  Image,
  TouchableOpacity,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import {
  Canvas,
  RoundedRect,
  Rect,
  Group,
  LinearGradient,
  vec,
  Shadow,
  Circle,
} from '@shopify/react-native-skia';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

import { colors } from '../theme';
import { TappablePiece } from './TappablePiece';
import { getThemeById, type PieceTheme } from '../config/pieceThemes';

const BOARD_SIZE = 8;
const BORDER_WIDTH = 0;
const MOVE_DURATION = 220; // ms

// ─── Classic chess board colors ───────────────────────────────────────────────
const DEFAULT_LIGHT_COLOR = '#F0D9B5'; // warm cream
const DEFAULT_DARK_COLOR = '#B58863'; // warm brown

const hapticOptions = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface SquareProps {
  x: number;
  y: number;
  width: number;
  height: number;
  isLight: boolean;
  lightColor: string;
  darkColor: string;
}

interface PieceData {
  type: string;
  color: 'white' | 'black';
  square: string;
}

interface AnimatingMove {
  from: string;
  to: string;
  pieceType: string;
  pieceColor: 'white' | 'black';
  capturedSquare?: string;
}

interface GameBoardProps {
  pieces?: PieceData[];
  onMove: (from: string, to: string) => boolean;
  locked?: boolean;
  highlightSquares?: string[];
  theme?: PieceTheme;
  getLegalMoves?: (square: string) => string[];
  currentTurn?: 'w' | 'b';
  isInCheck?: boolean;
  checkSquare?: string;
  castlingSquares?: string[];
  enPassantSquare?: string;
  onPromotion?: (from: string, to: string, promotion: string) => void;
  promotionSquare?: { from: string; to: string } | null;
  isFlipped?: boolean;
  /** Explicit pixel width for the board. Overrides auto-sizing. */
  boardWidth?: number;
  /** Explicit pixel height for the board. Overrides auto-sizing. */
  boardHeight?: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const FILE_LABELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const getSquarePosition = (
  square: string,
  isFlipped: boolean = false,
): { file: number; rank: number } => {
  let file = FILE_LABELS.indexOf(square[0]);
  let rank = parseInt(square[1], 10) - 1;
  rank = 7 - rank; // Default chess engine: 0 is rank 8, 7 is rank 1

  if (isFlipped) {
    file = 7 - file;
    rank = 7 - rank;
  }

  return { file, rank };
};

const getSquarePixelPos = (square: string, squareWidth: number, squareHeight: number, isFlipped: boolean = false) => {
  const { file, rank } = getSquarePosition(square, isFlipped);
  return {
    x: file * squareWidth + BORDER_WIDTH,
    y: rank * squareHeight + BORDER_WIDTH,
  };
};

// ─── Skia Square ──────────────────────────────────────────────────────────────
// Removed the LinearGradient overlay — it was washing out the board colors.
// The squares now render their solid theme color directly.

const Square: React.FC<SquareProps> = ({
  x,
  y,
  width,
  height,
  isLight,
  lightColor,
  darkColor,
}) => {
  const color = isLight ? lightColor : darkColor;
  return <Rect x={x} y={y} width={width} height={height} color={color} />;
};

// ─── Promotion Dialog ──────────────────────────────────────────────────────

interface PromotionDialogProps {
  squareSize: number;
  pieceColor: 'white' | 'black';
  onSelect: (piece: string) => void;
}

const PromotionDialog: React.FC<PromotionDialogProps> = ({
  squareSize,
  pieceColor,
  onSelect,
}) => {
  const promotionPieces = ['q', 'r', 'b', 'n'];
  const dialogSize = squareSize * 4.5;

  return (
    <View style={styles.promotionOverlay}>
      <View
        style={[
          styles.promotionDialog,
          {
            width: dialogSize,
            height: squareSize,
          },
        ]}
      >
        {promotionPieces.map(piece => {
          const pieceElement = getPieceComponent(piece, pieceColor, squareSize * 0.8);
          return (
            <TouchableOpacity
              key={piece}
              onPress={() => onSelect(piece)}
              style={[
                styles.promotionPiece,
                { width: squareSize, height: squareSize },
              ]}
            >
              {pieceElement}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// ─── Move Animation Overlay ──────────────────────────────────────────────────

interface MoveAnimationProps {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  squareSize: number;
  pieceType: string;
  pieceColor: 'white' | 'black';
  onComplete: () => void;
  isFlipped?: boolean;
}

const MoveAnimation: React.FC<MoveAnimationProps> = ({
  fromX,
  fromY,
  toX,
  toY,
  squareSize,
  pieceType,
  pieceColor,
  onComplete,
  isFlipped = false,
}) => {
  const translateX = useSharedValue(fromX);
  const translateY = useSharedValue(fromY);
  const hasStarted = useRef(false);

  if (!hasStarted.current) {
    hasStarted.current = true;
    translateX.value = withTiming(toX, {
      duration: MOVE_DURATION,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
    translateY.value = withTiming(
      toY,
      {
        duration: MOVE_DURATION,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      },
      finished => {
        if (finished) {
          runOnJS(onComplete)();
        }
      },
    );
  }

  const animStyle = useAnimatedStyle(() => ({
    position: 'absolute' as const,
    left: translateX.value,
    top: translateY.value,
    width: squareSize,
    height: squareSize,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    zIndex: 50,
  }));

  const pieceElement = getPieceComponent(pieceType, pieceColor, squareSize * 0.85);

  return (
    <Animated.View style={animStyle}>
      {pieceElement}
    </Animated.View>
  );
};

// ─── GameBoard ────────────────────────────────────────────────────────────────

export const GameBoard: React.FC<GameBoardProps> = ({
  pieces = [],
  onMove,
  locked = false,
  highlightSquares = [],
  theme,
  getLegalMoves,
  currentTurn = 'w',
  isInCheck = false,
  checkSquare,
  castlingSquares = [],
  enPassantSquare,
  onPromotion,
  promotionSquare,
  isFlipped = false,
  boardWidth: widthProp,
  boardHeight: heightProp,
}) => {
  const activeTheme = theme ?? getThemeById('classic');
  const { width: screenWidth } = useWindowDimensions();
  
  // Use explicit width/height if provided. Otherwise default to a square based on screenWidth.
  const bWidth = widthProp ?? Math.min(screenWidth, 640);
  const bHeight = heightProp ?? bWidth;
  
  const squareWidth = bWidth / BOARD_SIZE;
  const squareHeight = bHeight / BOARD_SIZE;

  // Use theme colors with fallback to classic chess colors
  const lightColor = activeTheme?.boardLightColor ?? DEFAULT_LIGHT_COLOR;
  const darkColor = activeTheme?.boardDarkColor ?? DEFAULT_DARK_COLOR;

  // ── Selection state ─────────────────────────────────────────────────────
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<string[]>([]);

  // ── Animation state ─────────────────────────────────────────────────────
  const [animatingMove, setAnimatingMove] = useState<AnimatingMove | null>(
    null,
  );
  const isAnimating = animatingMove !== null;

  // ── Execute a move with animation ───────────────────────────────────────
  const startMoveAnimation = useCallback(
    (from: string, to: string) => {
      const piece = pieces.find(p => p.square === from);
      if (!piece) return;

      const capturedPiece = pieces.find(p => p.square === to);

      setAnimatingMove({
        from,
        to,
        pieceType: piece.type,
        pieceColor: piece.color,
        capturedSquare: capturedPiece ? to : undefined,
      });

      setSelectedSquare(null);
      setLegalMoves([]);
    },
    [pieces],
  );

  const handleAnimationComplete = useCallback(() => {
    if (!animatingMove) return;
    const success = onMove(animatingMove.from, animatingMove.to);
    if (success) {
      ReactNativeHapticFeedback.trigger('notificationSuccess', hapticOptions);
    }
    setAnimatingMove(null);
  }, [animatingMove, onMove]);

  // ── Tap-to-select / tap-to-move ─────────────────────────────────────────
  const handlePieceTap = useCallback(
    (square: string) => {
      if (locked || isAnimating) return;

      const piece = pieces.find(p => p.square === square);
      if (!piece) return;

      const pieceIsWhite = piece.color === 'white';
      const isCurrentPlayersPiece =
        (currentTurn === 'w' && pieceIsWhite) ||
        (currentTurn === 'b' && !pieceIsWhite);

      if (selectedSquare === square) {
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      if (selectedSquare && !isCurrentPlayersPiece) {
        if (legalMoves.includes(square)) {
          startMoveAnimation(selectedSquare, square);
          return;
        }
        ReactNativeHapticFeedback.trigger('notificationError', hapticOptions);
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      if (!isCurrentPlayersPiece) return;

      setSelectedSquare(square);
      if (getLegalMoves) {
        setLegalMoves(getLegalMoves(square));
      } else {
        setLegalMoves([]);
      }
    },
    [
      locked,
      isAnimating,
      pieces,
      currentTurn,
      selectedSquare,
      legalMoves,
      getLegalMoves,
      startMoveAnimation,
    ],
  );

  const handleSquareTap = useCallback(
    (tappedSquare: string) => {
      if (!selectedSquare || locked || isAnimating) return;

      if (legalMoves.includes(tappedSquare)) {
        startMoveAnimation(selectedSquare, tappedSquare);
      } else {
        ReactNativeHapticFeedback.trigger('notificationError', hapticOptions);
        setSelectedSquare(null);
        setLegalMoves([]);
      }
    },
    [selectedSquare, legalMoves, locked, isAnimating, startMoveAnimation],
  );

  // ── Board squares ───────────────────────────────────────────────────────
  const squares = useMemo(() => {
    const result: SquareProps[] = [];
    for (let rank = 0; rank < BOARD_SIZE; rank++) {
      for (let file = 0; file < BOARD_SIZE; file++) {
        const isLight = (file + rank) % 2 === 0;
        result.push({
          x: file * squareWidth + BORDER_WIDTH,
          y: rank * squareHeight + BORDER_WIDTH,
          width: squareWidth,
          height: squareHeight,
          isLight,
          lightColor,
          darkColor,
        });
      }
    }
    return result;
  }, [squareWidth, squareHeight, lightColor, darkColor]);

  // ── Highlight rects ─────────────────────────────────────────────────────
  const highlightRects = useMemo(() => {
    return highlightSquares.map(sq => {
      const { file, rank } = getSquarePosition(sq);
      return {
        x: file * squareWidth + BORDER_WIDTH,
        y: rank * squareHeight + BORDER_WIDTH,
        square: sq,
      };
    });
  }, [highlightSquares, squareWidth, squareHeight]);

  // Check highlight
  const checkHighlight = useMemo(() => {
    if (!isInCheck || !checkSquare) return null;
    const { file, rank } = getSquarePosition(checkSquare);
    return {
      x: file * squareWidth + BORDER_WIDTH,
      y: rank * squareHeight + BORDER_WIDTH,
    };
  }, [isInCheck, checkSquare, squareWidth, squareHeight]);

  // Castling indicators
  const castlingHighlights = useMemo(() => {
    return castlingSquares.map(sq => {
      const { file, rank } = getSquarePosition(sq, isFlipped);
      return {
        x: file * squareWidth + BORDER_WIDTH,
        y: rank * squareHeight + BORDER_WIDTH,
        square: sq,
      };
    });
  }, [castlingSquares, squareWidth, squareHeight, isFlipped]);

  // En passant highlight
  const enPassantHighlight = useMemo(() => {
    if (!enPassantSquare) return null;
    const { file, rank } = getSquarePosition(enPassantSquare, isFlipped);
    return {
      x: file * squareWidth + BORDER_WIDTH,
      y: rank * squareHeight + BORDER_WIDTH,
      cx: file * squareWidth + BORDER_WIDTH + squareWidth / 2,
      cy: rank * squareHeight + BORDER_WIDTH + squareHeight / 2,
    };
  }, [enPassantSquare, squareWidth, squareHeight, isFlipped]);

  const selectedRect = useMemo(() => {
    if (!selectedSquare) return null;
    const { file, rank } = getSquarePosition(selectedSquare, isFlipped);
    return {
      x: file * squareWidth + BORDER_WIDTH,
      y: rank * squareHeight + BORDER_WIDTH,
    };
  }, [selectedSquare, squareWidth, squareHeight, isFlipped]);

  const legalMoveIndicators = useMemo(() => {
    // Remove duplicates. e.g., promotions generate 4 moves to the same target square.
    const uniqueMoves = Array.from(new Set(legalMoves));
    return uniqueMoves.map(sq => {
      const { file, rank } = getSquarePosition(sq, isFlipped);
      const isOccupied = pieces.some(p => p.square === sq);
      return {
        cx: file * squareWidth + BORDER_WIDTH + squareWidth / 2,
        cy: rank * squareHeight + BORDER_WIDTH + squareHeight / 2,
        square: sq,
        isCapture: isOccupied,
      };
    });
  }, [legalMoves, squareWidth, squareHeight, pieces]);

  // ── Tap overlay for empty legal squares ─────────────────────────────────
  const tapOverlaySquares = useMemo(() => {
    if (!selectedSquare) return [];
    
    // Deduplicate moves to handle pawn promotion targets
    const uniqueMoves = Array.from(new Set(legalMoves));
    
    return uniqueMoves
      .filter(sq => !pieces.some(p => p.square === sq))
      .map(sq => {
        const { file, rank } = getSquarePosition(sq, isFlipped);
        return {
          x: file * squareWidth + BORDER_WIDTH,
          y: rank * squareHeight + BORDER_WIDTH,
          square: sq,
        };
      });
  }, [selectedSquare, legalMoves, pieces, squareWidth, squareHeight, isFlipped]);

  // ── Hidden squares during animation ────────────────────────────────────
  const hiddenSquares = useMemo(() => {
    if (!animatingMove) return new Set<string>();
    const set = new Set<string>();
    set.add(animatingMove.from);
    if (animatingMove.capturedSquare) {
      set.add(animatingMove.capturedSquare);
    }
    return set;
  }, [animatingMove]);

  // ── Render piece ────────────────────────────────────────────────────────
  const renderPiece = (piece: PieceData) => {
    if (hiddenSquares.has(piece.square)) return null;

    const { file, rank } = getSquarePosition(piece.square, isFlipped);
    const pieceElement = getPieceComponent(piece.type, piece.color, Math.min(squareWidth, squareHeight) * 0.85);

    return (
      <TappablePiece
        key={piece.square}
        piece={pieceElement}
        x={file * squareWidth + BORDER_WIDTH}
        y={rank * squareHeight + BORDER_WIDTH}
        width={squareWidth}
        height={squareHeight}
        square={piece.square}
        isSelected={selectedSquare === piece.square}
        onTap={handlePieceTap}
        disabled={locked || isAnimating}
      />
    );
  };

  // ── Animation overlay positions ─────────────────────────────────────────
  const animOverlay = useMemo(() => {
    if (!animatingMove) return null;
    const from = getSquarePixelPos(animatingMove.from, squareWidth, squareHeight, isFlipped);
    const to = getSquarePixelPos(animatingMove.to, squareWidth, squareHeight, isFlipped);
    return { fromX: from.x, fromY: from.y, toX: to.x, toY: to.y };
  }, [animatingMove, squareWidth, squareHeight, isFlipped]);

  return (
    // ⚠️ Removed justifyContent/alignItems: center — these shift the coordinate
    // system so absolutely-positioned pieces don't line up with Skia squares.
    <View style={{ width: bWidth, height: bHeight }}>
      <Canvas style={StyleSheet.absoluteFill}>
        {squares.map((square, index) => (
          <Rect
            key={index}
            x={square.x}
            y={square.y}
            width={square.width}
            height={square.height}
            color={square.isLight ? square.lightColor : square.darkColor}
          />
        ))}

        {/* Last-move highlights */}
        {highlightRects.map(({ x, y, square }) => (
          <Group key={square}>
            <Rect
              x={x}
              y={y}
              width={squareWidth}
              height={squareHeight}
              color="#F4D03F"
              opacity={0.3}
            />
            <RoundedRect
              x={x + 2}
              y={y + 2}
              width={squareWidth - 4}
              height={squareHeight - 4}
              r={4}
              color="transparent"
              style="stroke"
              strokeWidth={3}
            >
              <LinearGradient
                start={vec(x, y)}
                end={vec(x + squareWidth, y + squareHeight)}
                colors={['#FFE66D', '#F4D03F']}
              />
              <Shadow dx={0} dy={0} blur={4} color="#FFE66D80" />
            </RoundedRect>
          </Group>
        ))}

        {/* Selected square highlight */}
        {selectedRect && (
          <Rect
            x={selectedRect.x}
            y={selectedRect.y}
            width={squareWidth}
            height={squareHeight}
            color={colors.accent.teal}
            opacity={0.35}
          />
        )}

        {/* Check highlight - red */}
        {checkHighlight && (
          <Rect
            x={checkHighlight.x}
            y={checkHighlight.y}
            width={squareWidth}
            height={squareHeight}
            color="#EF4444"
            opacity={0.45}
          />
        )}

        {/* Castling indicators - blue glow */}
        {castlingHighlights.map(({ x, y, square }) => (
          <RoundedRect
            key={`castling-${square}`}
            x={x + 3}
            y={y + 3}
            width={squareWidth - 6}
            height={squareHeight - 6}
            r={6}
            color="transparent"
            style="stroke"
            strokeWidth={2}
            opacity={0.6}
          >
            <LinearGradient
              start={vec(x, y)}
              end={vec(x + squareWidth, y + squareHeight)}
              colors={['#60A5FA', '#3B82F6']}
            />
          </RoundedRect>
        ))}

        {/* En passant highlight - purple */}
        {enPassantHighlight && (
          <Circle
            cx={enPassantHighlight.cx}
            cy={enPassantHighlight.cy}
            r={Math.min(squareWidth, squareHeight) * 0.18}
            color="#A855F7"
            opacity={0.6}
          />
        )}

        {/* Legal move indicators */}
        {legalMoveIndicators.map(({ cx, cy, square, isCapture }) =>
          isCapture ? (
            <Circle
              key={`legal-${square}`}
              cx={cx}
              cy={cy}
              r={Math.min(squareWidth, squareHeight) * 0.42}
              color={colors.accent.teal}
              opacity={0.45}
              style="stroke"
              strokeWidth={3}
            />
          ) : (
            <Circle
              key={`legal-${square}`}
              cx={cx}
              cy={cy}
              r={Math.min(squareWidth, squareHeight) * 0.14}
              color={colors.accent.teal}
              opacity={0.5}
            />
          ),
        )}
      </Canvas>

      {/* Static pieces */}
      {pieces.map(renderPiece)}

      {/* Move animation overlay */}
      {animatingMove && animOverlay && (
        <MoveAnimation
          fromX={animOverlay.fromX}
          fromY={animOverlay.fromY}
          toX={animOverlay.toX}
          toY={animOverlay.toY}
          squareSize={Math.min(squareWidth, squareHeight)}
          pieceType={animatingMove.pieceType}
          pieceColor={animatingMove.pieceColor}
          onComplete={handleAnimationComplete}
          isFlipped={isFlipped}
        />
      )}

      {/* Tap targets for empty legal-move squares */}
      {tapOverlaySquares.map(({ x, y, square }) => {
        const tapGesture = Gesture.Tap().onEnd(() => {
          'worklet';
          runOnJS(handleSquareTap)(square);
        });
        return (
          <GestureDetector key={`tap-${square}`} gesture={tapGesture}>
            <View
              style={[
                styles.tapTarget,
                {
                  left: x,
                  top: y,
                  width: squareWidth,
                  height: squareHeight,
                },
              ]}
            />
          </GestureDetector>
        );
      })}

      {/* Promotion Dialog */}
      {promotionSquare && (
        <PromotionDialog
          squareSize={Math.min(squareWidth, squareHeight)}
          pieceColor={currentTurn === 'w' ? 'white' : 'black'}
          onSelect={piece => {
            onPromotion?.(promotionSquare.from, promotionSquare.to, piece);
          }}
        />
      )}
    </View>
  );
};

// ─── Local piece images ──────────────────────────────────────────────────────

const PIECE_IMAGES = {
  white: {
    k: require('../assets/pieces/wK.png'),
    q: require('../assets/pieces/wQ.png'),
    r: require('../assets/pieces/wR.png'),
    b: require('../assets/pieces/wB.png'),
    n: require('../assets/pieces/wN.png'),
    p: require('../assets/pieces/wP.png'),
  },
  black: {
    k: require('../assets/pieces/bK.png'),
    q: require('../assets/pieces/bQ.png'),
    r: require('../assets/pieces/bR.png'),
    b: require('../assets/pieces/bB.png'),
    n: require('../assets/pieces/bN.png'),
    p: require('../assets/pieces/bP.png'),
  },
} as const;

const getPieceComponent = (
  type: string,
  color: 'white' | 'black',
  size: number,
): React.ReactElement => {
  const imageSource =
    PIECE_IMAGES[color][type as keyof typeof PIECE_IMAGES.white] ||
    PIECE_IMAGES[color].p;
    
  return (
    <Image
      source={imageSource}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
};
const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  canvas: {
    width: '100%',
    height: '100%',
  },
  tapTarget: {
    position: 'absolute',
    zIndex: 5,
  },
  promotionOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    zIndex: 100,
  },
  promotionDialog: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  promotionPiece: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
