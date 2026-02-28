import React from 'react';
import { StyleSheet, View, Image, Text } from 'react-native';
import { colors, spacing } from '../theme';
import type { CapturedPiece } from '../stores/chessStore';

// ─── Piece images for captured display ────────────────────────────────────────

const PIECE_IMAGES = {
  white: {
    p: require('../assets/pieces/wP.png'),
    n: require('../assets/pieces/wN.png'),
    b: require('../assets/pieces/wB.png'),
    r: require('../assets/pieces/wR.png'),
    q: require('../assets/pieces/wQ.png'),
    k: require('../assets/pieces/wK.png'),
  },
  black: {
    p: require('../assets/pieces/bP.png'),
    n: require('../assets/pieces/bN.png'),
    b: require('../assets/pieces/bB.png'),
    r: require('../assets/pieces/bR.png'),
    q: require('../assets/pieces/bQ.png'),
    k: require('../assets/pieces/bK.png'),
  },
} as const;

/** Render order for captured pieces (most valuable first) */
const PIECE_ORDER: Record<string, number> = { q: 0, r: 1, b: 2, n: 3, p: 4 };
const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const calculateAdvantage = (capturedPieces: CapturedPiece[]): number => {
  let whiteAdvantage = 0;
  let blackAdvantage = 0;

  capturedPieces.forEach(piece => {
    const value = PIECE_VALUES[piece.type] ?? 0;
    if (piece.color === 'white') {
      blackAdvantage += value;
    } else {
      whiteAdvantage += value;
    }
  });

  return whiteAdvantage - blackAdvantage;
};

interface CapturedPiecesProps {
  capturedPieces: CapturedPiece[];
}

export const CapturedPieces: React.FC<CapturedPiecesProps> = ({
  capturedPieces,
}) => {
  const advantage = calculateAdvantage(capturedPieces);

  if (capturedPieces.length === 0) return null;

  // Split by which side captured them
  const whiteCaptured = capturedPieces
    .filter(p => p.color === 'black') // black pieces captured by white
    .sort((a, b) => (PIECE_ORDER[a.type] ?? 5) - (PIECE_ORDER[b.type] ?? 5));

  const blackCaptured = capturedPieces
    .filter(p => p.color === 'white') // white pieces captured by black
    .sort((a, b) => (PIECE_ORDER[a.type] ?? 5) - (PIECE_ORDER[b.type] ?? 5));

  return (
    <View style={styles.container}>
      {/* Material advantage indicator */}
      {advantage !== 0 && (
        <View
          style={[
            styles.advantageBadge,
            advantage > 0 ? styles.advantagePositive : styles.advantageNegative,
          ]}
        >
          <Text
            style={[
              styles.advantageText,
              advantage > 0
                ? styles.advantageTextPositive
                : styles.advantageTextNegative,
            ]}
          >
            {advantage > 0 ? `+${advantage}` : `${advantage}`}
          </Text>
        </View>
      )}

      {/* White's captures (top) */}
      <View style={styles.row}>
        {whiteCaptured.map((piece, index) => (
          <Image
            key={`wc-${index}`}
            source={
              PIECE_IMAGES[piece.color][
                piece.type as keyof typeof PIECE_IMAGES.white
              ]
            }
            style={[styles.piece, index > 0 && styles.overlap]}
            resizeMode="contain"
          />
        ))}
      </View>

      {/* Black's captures (bottom) */}
      <View style={styles.row}>
        {blackCaptured.map((piece, index) => (
          <Image
            key={`bc-${index}`}
            source={
              PIECE_IMAGES[piece.color][
                piece.type as keyof typeof PIECE_IMAGES.white
              ]
            }
            style={[styles.piece, index > 0 && styles.overlap]}
            resizeMode="contain"
          />
        ))}
      </View>
    </View>
  );
};

const PIECE_SIZE = 22;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    minHeight: PIECE_SIZE + spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  piece: {
    width: PIECE_SIZE,
    height: PIECE_SIZE,
    opacity: 0.75,
  },
  overlap: {
    marginLeft: -6,
  },
  advantageBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    minWidth: 36,
    alignItems: 'center',
  },
  advantagePositive: {
    backgroundColor: '#DCFCE7',
  },
  advantageNegative: {
    backgroundColor: '#FEE2E2',
  },
  advantageText: {
    fontSize: 14,
    fontWeight: '700',
  },
  advantageTextPositive: {
    color: '#059669',
  },
  advantageTextNegative: {
    color: '#DC2626',
  },
});
