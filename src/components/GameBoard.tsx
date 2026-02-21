import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, Image } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Canvas, RoundedRect, Rect, Group, LinearGradient, vec, Shadow, Circle } from '@shopify/react-native-skia';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

import { colors } from '../theme';
import { TappablePiece } from './TappablePiece';
import { getThemeById, type PieceTheme } from '../config/pieceThemes';

const BOARD_SIZE = 8;
const BORDER_COLOR = colors.border.slate;
const BORDER_WIDTH = 2;
const MOVE_DURATION = 220; // ms

const hapticOptions = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

// ─── Types ────────────────────────────────────────────────────────────────────

interface SquareProps {
  x: number;
  y: number;
  size: number;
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
  capturedSquare?: string; // square of piece being captured
}

interface GameBoardProps {
  pieces?: PieceData[];
  onMove: (from: string, to: string) => boolean;
  locked?: boolean;
  highlightSquares?: string[];
  theme?: PieceTheme;
  getLegalMoves?: (square: string) => string[];
  currentTurn?: 'w' | 'b';
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const FILE_LABELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const getSquarePosition = (
  square: string,
  _squareSize: number,
): { file: number; rank: number } => {
  const file = FILE_LABELS.indexOf(square[0]);
  const rank = parseInt(square[1], 10) - 1;
  return { file, rank: 7 - rank };
};

const getSquarePixelPos = (square: string, squareSize: number) => {
  const { file, rank } = getSquarePosition(square, squareSize);
  return {
    x: file * squareSize + BORDER_WIDTH,
    y: rank * squareSize + BORDER_WIDTH,
  };
};

// ─── Skia Square ──────────────────────────────────────────────────────────────

const Square: React.FC<SquareProps> = ({ x, y, size, isLight, lightColor, darkColor }) => {
  const color = isLight ? lightColor : darkColor;
  return (
    <Group>
      <Rect x={x} y={y} width={size} height={size} color={color}>
        <LinearGradient
          start={vec(x, y)}
          end={vec(x + size, y + size)}
          colors={[
            isLight ? '#FFFFFF30' : '#FFFFFF15',
            '#00000000',
            isLight ? '#00000010' : '#00000030',
          ]}
        />
      </Rect>
    </Group>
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
}

const MoveAnimation: React.FC<MoveAnimationProps> = ({
  fromX, fromY, toX, toY, squareSize, pieceType, pieceColor, onComplete,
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
    translateY.value = withTiming(toY, {
      duration: MOVE_DURATION,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    }, (finished) => {
      if (finished) {
        runOnJS(onComplete)();
      }
    });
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

  const PieceImg = getPieceComponent(pieceType, pieceColor);

  return (
    <Animated.View style={animStyle}>
      <PieceImg size={squareSize * 0.85} />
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
}) => {
  const activeTheme = theme ?? getThemeById('classic');
  const { width: screenWidth } = useWindowDimensions();
  const maxAvailableWidth = Math.min(screenWidth - 48, 616);
  const boardSize = maxAvailableWidth - BORDER_WIDTH * 2;
  const squareSize = boardSize / BOARD_SIZE;
  const totalSize = maxAvailableWidth;

  // ── Selection state ─────────────────────────────────────────────────────
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<string[]>([]);

  // ── Animation state ─────────────────────────────────────────────────────
  const [animatingMove, setAnimatingMove] = useState<AnimatingMove | null>(null);
  const isAnimating = animatingMove !== null;

  // ── Execute a move with animation ───────────────────────────────────────
  const startMoveAnimation = useCallback(
    (from: string, to: string) => {
      const piece = pieces.find(p => p.square === from);
      if (!piece) return;

      // Check if it's a capture
      const capturedPiece = pieces.find(p => p.square === to);

      setAnimatingMove({
        from,
        to,
        pieceType: piece.type,
        pieceColor: piece.color,
        capturedSquare: capturedPiece ? to : undefined,
      });

      // Clear selection
      setSelectedSquare(null);
      setLegalMoves([]);
    },
    [pieces],
  );

  const handleAnimationComplete = useCallback(() => {
    if (!animatingMove) return;
    // Now actually execute the move in the store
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
      const isCurrentPlayersPiece = (currentTurn === 'w' && pieceIsWhite) ||
                                     (currentTurn === 'b' && !pieceIsWhite);

      if (selectedSquare === square) {
        // Deselect
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      if (selectedSquare && !isCurrentPlayersPiece) {
        // Potential capture on an opponent piece
        if (legalMoves.includes(square)) {
          startMoveAnimation(selectedSquare, square);
          return;
        }
        return;
      }

      if (!isCurrentPlayersPiece) return;

      // Select this piece
      setSelectedSquare(square);
      if (getLegalMoves) {
        setLegalMoves(getLegalMoves(square));
      } else {
        setLegalMoves([]);
      }
    },
    [locked, isAnimating, pieces, currentTurn, selectedSquare, legalMoves, getLegalMoves, startMoveAnimation],
  );

  const handleSquareTap = useCallback(
    (tappedSquare: string) => {
      if (!selectedSquare || locked || isAnimating) return;

      if (legalMoves.includes(tappedSquare)) {
        startMoveAnimation(selectedSquare, tappedSquare);
      } else {
        // Deselect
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
          x: file * squareSize + BORDER_WIDTH,
          y: rank * squareSize + BORDER_WIDTH,
          size: squareSize,
          isLight,
          lightColor: activeTheme.boardLightColor,
          darkColor: activeTheme.boardDarkColor,
        });
      }
    }
    return result;
  }, [squareSize, activeTheme]);

  // ── Highlight rects ─────────────────────────────────────────────────────
  const highlightRects = useMemo(() => {
    return highlightSquares.map(sq => {
      const { file, rank } = getSquarePosition(sq, squareSize);
      return {
        x: file * squareSize + BORDER_WIDTH,
        y: rank * squareSize + BORDER_WIDTH,
        square: sq,
      };
    });
  }, [highlightSquares, squareSize]);

  const selectedRect = useMemo(() => {
    if (!selectedSquare) return null;
    const { file, rank } = getSquarePosition(selectedSquare, squareSize);
    return {
      x: file * squareSize + BORDER_WIDTH,
      y: rank * squareSize + BORDER_WIDTH,
    };
  }, [selectedSquare, squareSize]);

  const legalMoveIndicators = useMemo(() => {
    return legalMoves.map(sq => {
      const { file, rank } = getSquarePosition(sq, squareSize);
      const isOccupied = pieces.some(p => p.square === sq);
      return {
        cx: file * squareSize + BORDER_WIDTH + squareSize / 2,
        cy: rank * squareSize + BORDER_WIDTH + squareSize / 2,
        square: sq,
        isCapture: isOccupied,
      };
    });
  }, [legalMoves, squareSize, pieces]);

  // ── Tap overlay for empty legal squares ─────────────────────────────────
  const tapOverlaySquares = useMemo(() => {
    if (!selectedSquare) return [];
    return legalMoves
      .filter(sq => !pieces.some(p => p.square === sq))
      .map(sq => {
        const { file, rank } = getSquarePosition(sq, squareSize);
        return {
          x: file * squareSize + BORDER_WIDTH,
          y: rank * squareSize + BORDER_WIDTH,
          square: sq,
        };
      });
  }, [selectedSquare, legalMoves, pieces, squareSize]);

  // ── Determine which pieces to hide during animation ─────────────────────
  const hiddenSquares = useMemo(() => {
    if (!animatingMove) return new Set<string>();
    const set = new Set<string>();
    set.add(animatingMove.from); // hide piece at origin
    if (animatingMove.capturedSquare) {
      set.add(animatingMove.capturedSquare); // hide captured piece
    }
    return set;
  }, [animatingMove]);

  // ── Render piece ────────────────────────────────────────────────────────
  const renderPiece = (piece: PieceData) => {
    // Hide pieces involved in animation
    if (hiddenSquares.has(piece.square)) return null;

    const pos = getSquarePixelPos(piece.square, squareSize);
    const PieceComponent = getPieceComponent(piece.type, piece.color);

    return (
      <TappablePiece
        key={piece.square}
        piece={<PieceComponent size={squareSize * 0.85} />}
        x={pos.x}
        y={pos.y}
        size={squareSize}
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
    const from = getSquarePixelPos(animatingMove.from, squareSize);
    const to = getSquarePixelPos(animatingMove.to, squareSize);
    return { fromX: from.x, fromY: from.y, toX: to.x, toY: to.y };
  }, [animatingMove, squareSize]);

  return (
    <View style={[styles.container, { width: totalSize, height: totalSize }]}>
      <Canvas style={styles.canvas}>
        <Group>
          <Shadow dx={0} dy={8} blur={24} color="#00000040" />
          <RoundedRect
            x={0} y={0}
            width={totalSize} height={totalSize}
            r={6} color={BORDER_COLOR}
          >
            <LinearGradient
              start={vec(0, 0)}
              end={vec(0, totalSize)}
              colors={['#FFFFFF30', '#00000030']}
            />
          </RoundedRect>
        </Group>

        <Group>
          <Shadow dx={0} dy={2} blur={4} color="#00000080" inner />
          <Rect
            x={BORDER_WIDTH} y={BORDER_WIDTH}
            width={boardSize} height={boardSize}
            color={BORDER_COLOR}
          />
        </Group>

        {squares.map((square, index) => (
          <Square
            key={index}
            x={square.x} y={square.y}
            size={square.size} isLight={square.isLight}
            lightColor={square.lightColor} darkColor={square.darkColor}
          />
        ))}

        {/* Last-move highlights */}
        {highlightRects.map(({ x, y, square }) => (
          <Group key={square}>
            <Rect x={x} y={y} width={squareSize} height={squareSize}
              color="#F4D03F" opacity={0.3} />
            <RoundedRect x={x + 2} y={y + 2}
              width={squareSize - 4} height={squareSize - 4}
              r={4} color="transparent" style="stroke" strokeWidth={3}
            >
              <LinearGradient start={vec(x, y)} end={vec(x + squareSize, y + squareSize)}
                colors={['#FFE66D', '#F4D03F']} />
              <Shadow dx={0} dy={0} blur={4} color="#FFE66D80" />
            </RoundedRect>
          </Group>
        ))}

        {/* Selected square highlight */}
        {selectedRect && (
          <Rect x={selectedRect.x} y={selectedRect.y}
            width={squareSize} height={squareSize}
            color={colors.accent.teal} opacity={0.35} />
        )}

        {/* Legal move indicators */}
        {legalMoveIndicators.map(({ cx, cy, square, isCapture }) =>
          isCapture ? (
            <Circle key={`legal-${square}`} cx={cx} cy={cy}
              r={squareSize * 0.42} color={colors.accent.teal}
              opacity={0.45} style="stroke" strokeWidth={3} />
          ) : (
            <Circle key={`legal-${square}`} cx={cx} cy={cy}
              r={squareSize * 0.14} color={colors.accent.teal} opacity={0.5} />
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
          squareSize={squareSize}
          pieceType={animatingMove.pieceType}
          pieceColor={animatingMove.pieceColor}
          onComplete={handleAnimationComplete}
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
            <View style={[styles.tapTarget, {
              left: x, top: y, width: squareSize, height: squareSize,
            }]} />
          </GestureDetector>
        );
      })}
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
): React.FC<{ size: number }> => {
  const imageSource =
    PIECE_IMAGES[color][type as keyof typeof PIECE_IMAGES.white] ||
    PIECE_IMAGES[color].p;
  const PieceImg: React.FC<{ size: number }> = ({ size }) => (
    <Image
      source={imageSource}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
  return PieceImg;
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
});
