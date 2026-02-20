import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { useChessClock, TimeControl } from '../hooks/useChessClock';
import { colors } from '../theme';

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

interface ClockDisplayProps {
  size?: 'small' | 'large';
}

export const ClockDisplay: React.FC<ClockDisplayProps> = ({
  size = 'large',
}) => {
  const {
    whiteClock,
    blackClock,
    currentTurn,
    isRunning,
    increment,
    timeControl,
    setTimeControl,
    toggleBerserk,
    startClock,
    stopClock,
    switchTurn,
    resetClock,
  } = useChessClock();

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        useChessClock.setState(state => {
          const activeClock =
            state.currentTurn === 'white' ? 'whiteClock' : 'blackClock';
          const player = state[activeClock];
          if (player.remainingTime <= 0) {
            return { isRunning: false };
          }
          return {
            [activeClock]: {
              ...player,
              remainingTime: player.remainingTime - 1,
            },
          };
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  const isWhiteActive = currentTurn === 'white' && isRunning;
  const isBlackActive = currentTurn === 'black' && isRunning;

  return (
    <View style={styles.container}>
      <View style={styles.timeControlRow}>
        {(['Bullet', 'Blitz', 'Rapid'] as TimeControl[]).map(control => (
          <Text
            key={control}
            style={[
              styles.timeControlButton,
              timeControl === control && styles.timeControlActive,
            ]}
            onPress={() => setTimeControl(control)}
          >
            {control}
          </Text>
        ))}
      </View>

      <View style={styles.clocksRow}>
        <View
          style={[
            styles.clockContainer,
            isWhiteActive && styles.activeClock,
            whiteClock.isBerserk && styles.berserkClock,
          ]}
        >
          <Text style={styles.clockLabel}>White</Text>
          <Text
            style={[
              styles.clockTime,
              size === 'small' && styles.clockTimeSmall,
              whiteClock.remainingTime <= 10 && styles.lowTime,
            ]}
          >
            {formatTime(whiteClock.remainingTime)}
          </Text>
          <Text
            style={styles.berserkButton}
            onPress={() => toggleBerserk('white')}
          >
            {whiteClock.isBerserk ? '🔪 BERSERK' : 'Berserk'}
          </Text>
        </View>

        <View style={styles.controls}>
          <Text style={styles.controlButton} onPress={startClock}>
            ▶
          </Text>
          <Text style={styles.controlButton} onPress={stopClock}>
            ⏸
          </Text>
          <Text style={styles.controlButton} onPress={resetClock}>
            ↺
          </Text>
        </View>

        <View
          style={[
            styles.clockContainer,
            isBlackActive && styles.activeClock,
            blackClock.isBerserk && styles.berserkClock,
          ]}
        >
          <Text style={styles.clockLabel}>Black</Text>
          <Text
            style={[
              styles.clockTime,
              size === 'small' && styles.clockTimeSmall,
              blackClock.remainingTime <= 10 && styles.lowTime,
            ]}
          >
            {formatTime(blackClock.remainingTime)}
          </Text>
          <Text
            style={styles.berserkButton}
            onPress={() => toggleBerserk('black')}
          >
            {blackClock.isBerserk ? '🔪 BERSERK' : 'Berserk'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: colors.background.cream,
  },
  timeControlRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 8,
  },
  timeControlButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.muted,
    borderWidth: 2,
    borderColor: colors.border.slate,
  },
  timeControlActive: {
    backgroundColor: colors.primary.slate,
    color: colors.text.cream,
  },
  clocksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clockContainer: {
    flex: 1,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.border.slate,
    alignItems: 'center',
  },
  activeClock: {
    backgroundColor: colors.accent.teal,
  },
  berserkClock: {
    borderColor: colors.accent.coral,
    borderWidth: 3,
  },
  clockLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text.muted,
    marginBottom: 4,
  },
  clockTime: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.text.slate,
    fontVariant: ['tabular-nums'],
  },
  clockTimeSmall: {
    fontSize: 20,
  },
  lowTime: {
    color: colors.accent.coral,
  },
  berserkButton: {
    marginTop: 8,
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent.coral,
  },
  controls: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 8,
  },
  controlButton: {
    fontSize: 24,
    padding: 8,
  },
});
