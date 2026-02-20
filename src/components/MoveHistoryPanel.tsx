import React from 'react';
import { StyleSheet, View, Text, FlatList } from 'react-native';
import { useChessStore } from '../stores/chessStore';
import { useChessClock } from '../hooks/useChessClock';
import { colors } from '../theme';

interface MoveItem {
  moveNumber: number;
  white: string;
  whiteTime?: number;
  black: string;
  blackTime?: number;
  id: string;
}

export const MoveHistoryPanel: React.FC = () => {
  const moveHistory = useChessStore(state => state.moveHistory);
  const moveTimes = useChessClock(state => state.moveTimes);

  const formattedMoves: MoveItem[] = React.useMemo(() => {
    const moves: MoveItem[] = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      const whiteTime = moveTimes[i]?.timeSpent;
      const blackTime = moveTimes[i + 1]?.timeSpent;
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

  const renderItem = ({ item }: { item: MoveItem }) => (
    <View style={styles.moveRow}>
      <Text style={styles.moveNumber}>{item.moveNumber}.</Text>
      <View style={styles.moveContent}>
        <Text style={styles.move}>{item.white}</Text>
        {item.whiteTime !== undefined && (
          <Text style={styles.time}>+{item.whiteTime}s</Text>
        )}
      </View>
      <View style={styles.moveContent}>
        <Text style={styles.move}>{item.black}</Text>
        {item.blackTime !== undefined && (
          <Text style={styles.time}>+{item.blackTime}s</Text>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Move History</Text>
      <FlatList
        data={formattedMoves}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.cream,
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.slate,
    marginBottom: 16,
  },
  moveRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.cream,
  },
  moveNumber: {
    width: 40,
    fontSize: 14,
    color: colors.text.muted,
  },
  moveContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  move: {
    flex: 1,
    fontSize: 14,
    color: colors.text.slate,
    fontFamily: 'monospace',
  },
  time: {
    fontSize: 10,
    color: colors.text.muted,
    minWidth: 30,
  },
});
