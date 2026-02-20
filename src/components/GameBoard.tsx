import React, { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Canvas, RoundedRect, Rect, Group } from '@shopify/react-native-skia';
import { colors } from '../theme';
import { DraggablePiece } from './DraggablePiece';
import { getThemeById, type PieceTheme } from '../config/pieceThemes';

const BOARD_SIZE = 8;
const BORDER_COLOR = colors.border.slate;
const BORDER_WIDTH = 2;

interface SquareProps {
  x: number;
  y: number;
  size: number;
  isLight: boolean;
  lightColor: string;
  darkColor: string;
}

const Square: React.FC<SquareProps> = ({ x, y, size, isLight, lightColor, darkColor }) => {
  return (
    <Rect
      x={x}
      y={y}
      width={size}
      height={size}
      color={isLight ? lightColor : darkColor}
    />
  );
};

interface PieceData {
  type: string;
  color: 'white' | 'black';
  square: string;
}

interface GameBoardProps {
  pieces?: PieceData[];
  onMove: (from: string, to: string) => boolean;
  /** When true, pieces cannot be dragged (puzzle solve mode) */
  locked?: boolean;
  /** Chess squares to highlight, e.g. ['e2', 'e4'] for last-move indication */
  highlightSquares?: string[];
  /** Active piece + board colour theme (defaults to 'classic') */
  theme?: PieceTheme;
}

const FILE_LABELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const getSquarePosition = (
  square: string,
  _squareSize: number,
): { file: number; rank: number } => {
  const file = FILE_LABELS.indexOf(square[0]);
  const rank = parseInt(square[1], 10) - 1;
  return { file, rank: 7 - rank };
};

export const GameBoard: React.FC<GameBoardProps> = ({
  pieces = [],
  onMove,
  locked = false,
  highlightSquares = [],
  theme,
}) => {
  const activeTheme = theme ?? getThemeById('classic');
  const { width: screenWidth } = useWindowDimensions();
  const boardSize = screenWidth;
  const squareSize = boardSize / BOARD_SIZE;
  const totalSize = boardSize + BORDER_WIDTH * 2;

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

  const renderPiece = (piece: PieceData) => {
    const { file, rank } = getSquarePosition(piece.square, squareSize);
    const x = file * squareSize + BORDER_WIDTH;
    const y = rank * squareSize + BORDER_WIDTH;
    const PieceComponent = getPieceComponent(piece.type, piece.color);
    const pieceColor =
      piece.color === 'white'
        ? activeTheme.lightPieceColor
        : activeTheme.darkPieceColor;

    return (
      <DraggablePiece
        key={piece.square}
        piece={<PieceComponent size={squareSize * 0.85} color={pieceColor} />}
        x={x}
        y={y}
        size={squareSize}
        onMove={onMove}
        fromSquare={piece.square}
        boardSize={boardSize}
        disabled={locked}
      />
    );
  };

  return (
    <View style={[styles.container, { width: totalSize, height: totalSize }]}>
      <Canvas style={styles.canvas}>
        <RoundedRect
          x={0}
          y={0}
          width={totalSize}
          height={totalSize}
          r={0}
          color={BORDER_COLOR}
        />
        <Rect
          x={BORDER_WIDTH}
          y={BORDER_WIDTH}
          width={boardSize}
          height={boardSize}
          color={BORDER_COLOR}
        />
        {squares.map((square, index) => (
          <Square
            key={index}
            x={square.x}
            y={square.y}
            size={square.size}
            isLight={square.isLight}
            lightColor={square.lightColor}
            darkColor={square.darkColor}
          />
        ))}
        {/* Last-move / puzzle highlight overlays */}
        {highlightRects.map(({ x, y, square }) => (
          <Group key={square} opacity={0.4}>
            <Rect
              x={x}
              y={y}
              width={squareSize}
              height={squareSize}
              color="#F4D03F"
            />
          </Group>
        ))}
      </Canvas>
      {pieces.map(renderPiece)}
    </View>
  );
};

const getPieceComponent = (
  type: string,
  color: 'white' | 'black',
): React.FC<{ size: number; color?: string }> => {
  const pieces = {
    white: {
      k: require('./pieces/WhiteKing').WhiteKing,
      q: require('./pieces/WhiteQueen').WhiteQueen,
      r: require('./pieces/WhiteRook').WhiteRook,
      b: require('./pieces/WhiteBishop').WhiteBishop,
      n: require('./pieces/WhiteKnight').WhiteKnight,
      p: require('./pieces/WhitePawn').WhitePawn,
    },
    black: {
      k: require('./pieces/BlackKing').BlackKing,
      q: require('./pieces/BlackQueen').BlackQueen,
      r: require('./pieces/BlackRook').BlackRook,
      b: require('./pieces/BlackBishop').BlackBishop,
      n: require('./pieces/BlackKnight').BlackKnight,
      p: require('./pieces/BlackPawn').BlackPawn,
    },
  };
  return pieces[color][type as keyof typeof pieces.white] || pieces[color].p;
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
});
