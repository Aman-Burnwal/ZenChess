import React, { useRef, useEffect } from 'react';
import { StyleSheet, View, Text, FlatList } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  FadeInRight,
} from 'react-native-reanimated';
import { useChessStore } from '../stores/chessStore';
import { useChessClock } from '../hooks/useChessClock';
import { colors, spacing, borderRadius, shadows } from '../theme';

interface MoveItem {
  moveNumber: number;
  white: string;
  whiteTime?: number;
  black: string;
  blackTime?: number;
  id: string;
}

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const TimeBadge: React.FC<{ seconds?: number }> = ({ seconds }) => {
  if (seconds === undefined) return null;
  return (
    <View style={styles.timeBadge}>
      <Text style={styles.timeBadgeText}>{formatTime(seconds)}</Text>
    </View>
  );
};

const MoveRow: React.FC<{ item: MoveItem; isLast: boolean }> = ({ item, isLast }) => (
  <Animated.View
    entering={FadeInRight.duration(250).delay(50)}
    style={[
      styles.moveRow,
      isLast && styles.moveRowHighlight,
      item.moveNumber % 2 === 0 && styles.moveRowAlt,
    ]}
  >
    <Text style={styles.moveNumber}>{item.moveNumber}.</Text>
    <View style={styles.moveCell}>
      <Text style={[styles.moveText, isLast && styles.moveTextHighlight]}>
        {item.white || '…'}
      </Text>
      <TimeBadge seconds={item.whiteTime} />
    </View>
    <View style={styles.moveCell}>
      <Text style={[styles.moveText, isLast && !item.black && styles.moveTextMuted]}>
        {item.black || '…'}
      </Text>
      <TimeBadge seconds={item.blackTime} />
    </View>
  </Animated.View>
);

export const MoveHistoryPanel: React.FC = () => {
  const moveHistory = useChessStore(state => state.moveHistory);
  const moveTimes = useChessClock(state => state.moveTimes);
  const listRef = useRef<FlatList>(null);

  const increment = useChessClock(state => state.increment);

  const formattedMoves: MoveItem[] = React.useMemo(() => {
    const moves: MoveItem[] = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      const whiteRec = moveTimes[i];
      const blackRec = moveTimes[i + 1];
      
      const whiteTime = whiteRec ? whiteRec.clockAfter + increment : undefined;
      const blackTime = blackRec ? blackRec.clockAfter + increment : undefined;

      moves.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: moveHistory[i] || '',
        whiteTime,
        black: moveHistory[i + 1] || '',
        blackTime,
        id: `${Math.floor(i / 2) + 1}`,
      });
    }
    return moves;
  }, [moveHistory, moveTimes]);

  // Auto-scroll to last move
  useEffect(() => {
    if (formattedMoves.length > 0) {
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [formattedMoves.length]);

  return (
    <View style={styles.container}>
      {/* Grab handle */}
      <View style={styles.grabHandle} />

      <Text style={styles.title}>Move History</Text>

      {/* Header row */}
      <View style={styles.headerRow}>
        <Text style={styles.headerNum}>#</Text>
        <Text style={styles.headerCell}>White</Text>
        <Text style={styles.headerCell}>Black</Text>
      </View>

      {formattedMoves.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No moves yet</Text>
          <Text style={styles.emptySubtext}>Make your first move!</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={formattedMoves}
          renderItem={({ item, index }) => (
            <MoveRow item={item} isLast={index === formattedMoves.length - 1} />
          )}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.cream,
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.base,
  },
  grabHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border.cream,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text.slate,
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  // ─── Header ─────────────────────────────────────────
  headerRow: {
    flexDirection: 'row',
    paddingVertical: spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: colors.border.slate,
    marginBottom: spacing.xs,
  },
  headerNum: {
    width: 36,
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerCell: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // ─── Move rows ──────────────────────────────────────
  listContent: {
    paddingBottom: spacing.md,
  },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  moveRowAlt: {
    backgroundColor: `${colors.border.cream}40`,
  },
  moveRowHighlight: {
    backgroundColor: `${colors.accent.yellow}30`,
    borderWidth: 1,
    borderColor: `${colors.accent.yellow}60`,
    borderRadius: borderRadius.sm,
  },
  moveNumber: {
    width: 36,
    fontSize: 13,
    fontWeight: '600',
    color: colors.text.muted,
    fontVariant: ['tabular-nums'],
  },
  moveCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  moveText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text.slate,
    fontFamily: 'monospace',
  },
  moveTextHighlight: {
    fontWeight: '800',
  },
  moveTextMuted: {
    color: colors.text.muted,
  },
  // ─── Time badge ─────────────────────────────────────
  timeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    backgroundColor: `${colors.border.cream}80`,
  },
  timeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.muted,
    fontVariant: ['tabular-nums'],
  },
  // ─── Empty state ────────────────────────────────────
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.muted,
  },
  emptySubtext: {
    fontSize: 13,
    color: colors.text.muted,
    opacity: 0.7,
  },
});
