/**
 * PieceThemeSelector.tsx
 * Bottom-sheet theme picker. Locked themes show a lock icon unless
 * the user is a supporter.
 */

import React, { useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { PIECE_THEMES, type PieceTheme } from '../config/pieceThemes';
import { usePieceThemeStore } from '../stores/pieceThemeStore';
import { useIAPStore } from '../stores/iapStore';
import { colors, borderRadius, spacing, shadows, minTouchSize } from '../theme';

interface PieceThemeSelectorProps {
  visible: boolean;
  onClose: () => void;
}

// ─── Theme card ──────────────────────────────────────────────────────────────

interface ThemeCardProps {
  theme: PieceTheme;
  isActive: boolean;
  isLocked: boolean;
  onPress: () => void;
}

const ThemeCard: React.FC<ThemeCardProps> = ({ theme, isActive, isLocked, onPress }) => (
  <TouchableOpacity
    style={[
      styles.card,
      isActive && styles.cardActive,
      isLocked && styles.cardLocked,
    ]}
    onPress={onPress}
    activeOpacity={0.8}
    disabled={isLocked}
  >
    {/* Mini board preview */}
    <View style={styles.preview}>
      {[0, 1, 2, 3].map(i => (
        <View
          key={i}
          style={[
            styles.previewSquare,
            {
              backgroundColor:
                i % 2 === 0 ? theme.boardLightColor : theme.boardDarkColor,
            },
          ]}
        />
      ))}
    </View>

    {/* Piece colour dots */}
    <View style={styles.dotsRow}>
      <View style={[styles.dot, { backgroundColor: theme.lightPieceColor, borderColor: colors.border.slate }]} />
      <View style={[styles.dot, { backgroundColor: theme.darkPieceColor, borderColor: colors.border.slate }]} />
    </View>

    <View style={styles.cardBody}>
      <Text style={styles.cardEmoji}>{theme.emoji}</Text>
      <Text style={[styles.cardName, isLocked && styles.cardNameLocked]}>
        {theme.name}
      </Text>
      {isActive && <Text style={styles.activeLabel}>Active</Text>}
      {isLocked && <Text style={styles.lockLabel}>🔒 Supporter</Text>}
    </View>
  </TouchableOpacity>
);

// ─── Main component ───────────────────────────────────────────────────────────

export const PieceThemeSelector: React.FC<PieceThemeSelectorProps> = ({
  visible,
  onClose,
}) => {
  const bottomSheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['40%'], []);

  const { activeThemeId, setTheme } = usePieceThemeStore();
  const isSupporter = useIAPStore(s => s.isSupporter);

  React.useEffect(() => {
    if (visible) {
      bottomSheetRef.current?.expand();
    } else {
      bottomSheetRef.current?.close();
    }
  }, [visible]);

  const handleSheetChange = useCallback(
    (index: number) => {
      if (index === -1) onClose();
    },
    [onClose],
  );

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.35}
      />
    ),
    [],
  );

  const handleSelect = useCallback(
    (theme: PieceTheme) => {
      if (theme.requiresSupporter && !isSupporter) return;
      setTheme(theme.id);
      onClose();
    },
    [isSupporter, setTheme, onClose],
  );

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onChange={handleSheetChange}
      handleIndicatorStyle={styles.indicator}
      backgroundStyle={styles.sheetBg}
    >
      <BottomSheetView style={styles.content}>
        <Text style={styles.title}>Piece Themes</Text>
        <Text style={styles.sub}>
          {isSupporter
            ? 'All themes unlocked ★'
            : 'Unlock extra themes with Supporter'}
        </Text>

        <View style={styles.grid}>
          {PIECE_THEMES.map(theme => (
            <ThemeCard
              key={theme.id}
              theme={theme}
              isActive={theme.id === activeThemeId}
              isLocked={theme.requiresSupporter && !isSupporter}
              onPress={() => handleSelect(theme)}
            />
          ))}
        </View>
      </BottomSheetView>
    </BottomSheet>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  sheetBg: {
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
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text.slate,
    marginBottom: 2,
    paddingTop: spacing.sm,
  },
  sub: {
    fontSize: 13,
    color: colors.text.muted,
    marginBottom: spacing.base,
  },
  grid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  card: {
    flex: 1,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    backgroundColor: colors.background.cream,
    alignItems: 'center',
    gap: spacing.xs,
    shadowColor: colors.border.slate,
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  cardActive: {
    backgroundColor: colors.primary.slate,
  },
  cardLocked: {
    opacity: 0.55,
  },
  preview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 36,
    height: 36,
    borderWidth: 1,
    borderColor: colors.border.slate,
    borderRadius: 2,
    overflow: 'hidden',
  },
  previewSquare: {
    width: '50%',
    height: '50%',
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  cardBody: {
    alignItems: 'center',
    gap: 2,
  },
  cardEmoji: {
    fontSize: 16,
  },
  cardName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text.slate,
    textAlign: 'center',
  },
  cardNameLocked: {
    color: colors.text.muted,
  },
  activeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.background.cream,
    letterSpacing: 0.5,
  },
  lockLabel: {
    fontSize: 10,
    color: colors.text.muted,
    fontWeight: '600',
  },
});
