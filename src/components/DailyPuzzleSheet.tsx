import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetView,
  BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { usePuzzleStore } from '../stores/puzzleStore';
import { colors, spacing, borderRadius, shadows, minTouchSize, hitSlop } from '../theme';

const THEME_LABEL_MAP: Record<string, string> = {
  advantage: 'Advantage',
  attackingF2F7: 'Attacking f2/f7',
  backRankMate: 'Back Rank Mate',
  bishopEndgame: 'Bishop Endgame',
  capturingDefender: 'Capturing Defender',
  castling: 'Castling',
  clearance: 'Clearance',
  crushing: 'Crushing',
  defensiveMove: 'Defensive Move',
  deflection: 'Deflection',
  discoveredAttack: 'Discovered Attack',
  doubleBishops: 'Double Bishops',
  doubleCheck: 'Double Check',
  endgame: 'Endgame',
  enPassant: 'En Passant',
  equality: 'Equality',
  exposedKing: 'Exposed King',
  fork: 'Fork',
  hangingPiece: 'Hanging Piece',
  hookMate: 'Hook Mate',
  interference: 'Interference',
  intermezzo: 'Intermezzo',
  kingsideAttack: 'Kingside Attack',
  knightEndgame: 'Knight Endgame',
  long: 'Long Puzzle',
  master: 'Master Game',
  mate: 'Checkmate',
  mateIn1: 'Mate in 1',
  mateIn2: 'Mate in 2',
  mateIn3: 'Mate in 3',
  middlegame: 'Middlegame',
  oneMove: 'One Move',
  opening: 'Opening',
  pawnEndgame: 'Pawn Endgame',
  pin: 'Pin',
  promotion: 'Promotion',
  queenEndgame: 'Queen Endgame',
  queensideAttack: 'Queenside Attack',
  quietMove: 'Quiet Move',
  rookEndgame: 'Rook Endgame',
  sacrifice: 'Sacrifice',
  short: 'Short Puzzle',
  skewer: 'Skewer',
  smotheredMate: 'Smothered Mate',
  superGM: 'Super GM',
  trappedPiece: 'Trapped Piece',
  underPromotion: 'Underpromotion',
  veryLong: 'Very Long',
  xRayAttack: 'X-Ray Attack',
  zugzwang: 'Zugzwang',
};

const formatTheme = (theme: string): string =>
  THEME_LABEL_MAP[theme] ?? theme.replace(/([A-Z])/g, ' $1').trim();

const formatDate = (): string => {
  const d = new Date();
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
};

const getRatingLabel = (rating: number): { label: string; color: string } => {
  if (rating < 1200) return { label: 'Beginner', color: '#4ECDC4' };
  if (rating < 1500) return { label: 'Intermediate', color: '#FFE66D' };
  if (rating < 1800) return { label: 'Advanced', color: '#FF9F43' };
  if (rating < 2200) return { label: 'Expert', color: '#FF6B6B' };
  return { label: 'Master', color: '#A29BFE' };
};

/**
 * In FEN notation the active-color field is the side TO MOVE.
 * 'b' → Black to move  → puzzle asks Black to find the best move
 * 'w' → White to move  → puzzle asks White to find the best move
 */
const getSideToMove = (fen?: string): { label: string; symbol: string } => {
  const active = fen?.split(' ')[1];
  return active === 'b'
    ? { label: 'Black', symbol: '♚' }
    : { label: 'White', symbol: '♔' };
};

export const DailyPuzzleSheet: React.FC = () => {
  const bottomSheetRef = useRef<BottomSheet>(null);
  // Two snap points: a compact preview and a more expanded view
  const snapPoints = useMemo(() => ['45%', '65%'], []);

  const { puzzle, isLoading, error, isSolved, isSheetOpen, startSolve, closeSheet } =
    usePuzzleStore();

  // FIX: Imperatively drive open/close so the sheet responds every time
  // isSheetOpen flips to true, not just on first render.
  useEffect(() => {
    if (isSheetOpen) {
      bottomSheetRef.current?.snapToIndex(0);
    } else {
      bottomSheetRef.current?.close();
    }
  }, [isSheetOpen]);

  const handleSheetChange = useCallback(
    (index: number) => {
      // Sheet was dragged fully closed by the user — sync store state
      if (index === -1) {
        closeSheet();
      }
    },
    [closeSheet],
  );

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.4}
      />
    ),
    [],
  );

  const handleSolve = useCallback(() => {
    startSolve();
    // FIX: close via ref so the sheet actually animates shut
    bottomSheetRef.current?.close();
  }, [startSolve]);

  // FIX: Close via ref AND sync store so both are always in agreement
  const handleClose = useCallback(() => {
    bottomSheetRef.current?.close();
    // closeSheet() will also be called via handleSheetChange when index hits -1,
    // but calling it here makes the store update instant rather than waiting for
    // the close animation to finish.
    closeSheet();
  }, [closeSheet]);

  const ratingInfo = puzzle ? getRatingLabel(puzzle.rating) : null;
  const visibleThemes = puzzle?.themes?.slice(0, 4) ?? [];
  // FIX: derive side-to-move correctly (was previously inverted)
  const sideToMove = getSideToMove(puzzle?.fen);

  return (
    <BottomSheet
      ref={bottomSheetRef}
      // Start closed; useEffect drives open/close imperatively
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onChange={handleSheetChange}
      handleIndicatorStyle={styles.indicator}
      backgroundStyle={styles.sheetBackground}
      // Prevent layout jump when the keyboard appears on smaller devices
      keyboardBehavior="extend"
      keyboardBlurBehavior="restore"
    >
      <BottomSheetView style={styles.content}>
        {/* ── Header ───────────────────────────────────────────── */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>♟ Daily Puzzle</Text>
            <Text style={styles.subtitle}>{formatDate()}</Text>
          </View>
          <TouchableOpacity onPress={handleClose} style={styles.closeBtn} hitSlop={12}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* ── Loading ──────────────────────────────────────────── */}
        {isLoading && (
          <View style={styles.centreRow}>
            <ActivityIndicator color={colors.primary.slate} size="large" />
            <Text style={styles.loadingText}>Loading puzzle…</Text>
          </View>
        )}

        {/* ── Error ────────────────────────────────────────────── */}
        {error && !isLoading && (
          <View style={styles.centreRow}>
            <Text style={styles.errorIcon}>⚠️</Text>
            <Text style={styles.errorText}>Could not load puzzle</Text>
            <Text style={styles.errorDetail}>{error}</Text>
          </View>
        )}

        {/* ── Puzzle info (only when data is ready) ────────────── */}
        {puzzle && !isLoading && (
          <View style={styles.body}>
            {/* FIX: Solved banner is scoped inside the puzzle block so it
                never renders without puzzle data */}
            {isSolved && (
              <View style={styles.solvedBanner}>
                <Text style={styles.solvedText}>🎉 Puzzle Solved!</Text>
              </View>
            )}

            {/* Rating row */}
            <View style={styles.ratingRow}>
              <View style={[styles.ratingBadge, { borderColor: ratingInfo!.color }]}>
                <Text style={[styles.ratingNumber, { color: ratingInfo!.color }]}>
                  {puzzle.rating}
                </Text>
                <Text style={[styles.ratingLabel, { color: ratingInfo!.color }]}>
                  {ratingInfo!.label}
                </Text>
              </View>
              <Text style={styles.puzzleIdLabel}>#{puzzle.id}</Text>
            </View>

            {/* Themes */}
            {visibleThemes.length > 0 && (
              <View style={styles.themesRow}>
                {visibleThemes.map(theme => (
                  <View key={theme} style={styles.themeChip}>
                    <Text style={styles.themeChipText}>{formatTheme(theme)}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* FIX: Instruction now shows the correct side to move */}
            <Text style={styles.instruction}>
              Find the best move for{' '}
              <Text style={styles.instructionBold}>
                {sideToMove.label} {sideToMove.symbol}
              </Text>
            </Text>

            {/* Action buttons */}
            {isSolved ? (
              <TouchableOpacity style={styles.viewBtn} onPress={handleClose} activeOpacity={0.85}>
                <Text style={styles.viewBtnText}>View Board</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.solveBtn} onPress={handleSolve} activeOpacity={0.85}>
                <Text style={styles.solveBtnText}>Solve Puzzle</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </BottomSheetView>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: colors.background.cream,
    borderTopWidth: 2,
    borderTopColor: colors.border.slate,
    borderLeftWidth: 2,
    borderLeftColor: colors.border.slate,
    borderRightWidth: 2,
    borderRightColor: colors.border.slate,
  },
  indicator: {
    backgroundColor: colors.border.slate,
    width: 40,
    height: 3,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
    paddingTop: spacing.sm,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text.slate,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: colors.text.muted,
    marginTop: 2,
  },
  closeBtn: {
    width: minTouchSize,
    height: minTouchSize,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.cream,
  },
  closeBtnText: {
    fontSize: 14,
    color: colors.text.slate,
    fontWeight: '600',
  },
  centreRow: {
    alignItems: 'center',
    paddingVertical: spacing['2xl'],
    gap: spacing.sm,
  },
  loadingText: {
    color: colors.text.muted,
    fontSize: 15,
  },
  errorIcon: {
    fontSize: 36,
  },
  errorText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text.slate,
  },
  errorDetail: {
    fontSize: 13,
    color: colors.text.muted,
    textAlign: 'center',
  },
  body: {
    gap: spacing.base,
  },
  solvedBanner: {
    backgroundColor: colors.accent.teal,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  solvedText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.background.cream,
    letterSpacing: 0.5,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  ratingBadge: {
    borderWidth: 2,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  ratingNumber: {
    fontSize: 20,
    fontWeight: '700',
  },
  ratingLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  puzzleIdLabel: {
    fontSize: 13,
    color: colors.text.muted,
    fontFamily: 'monospace',
  },
  themesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  themeChip: {
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: colors.background.cream,
  },
  themeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.slate,
  },
  instruction: {
    fontSize: 15,
    color: colors.text.muted,
    lineHeight: 22,
  },
  instructionBold: {
    color: colors.text.slate,
    fontWeight: '700',
  },
  solveBtn: {
    backgroundColor: colors.primary.slate,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.md,
    alignItems: 'center',
    shadowColor: colors.border.slate,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  solveBtnText: {
    color: colors.background.cream,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  viewBtn: {
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.background.cream,
    shadowColor: colors.border.slate,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  viewBtnText: {
    color: colors.text.slate,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});