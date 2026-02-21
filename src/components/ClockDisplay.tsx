import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useChessClock, TimeControl } from '../hooks/useChessClock';
import { colors, spacing, borderRadius, shadows, minTouchSize } from '../theme';

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

interface ClockDisplayProps {
  size?: 'small' | 'large';
}

// ─── Animated clock card ────────────────────────────────────────────────────
const ClockCard: React.FC<{
  label: string;
  time: number;
  isActive: boolean;
  isBerserk: boolean;
  onBerserk: () => void;
  size: 'small' | 'large';
}> = ({ label, time, isActive, isBerserk, onBerserk, size }) => {
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  useEffect(() => {
    if (time <= 10 && isActive) {
      // Pulsing red glow when < 10s
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.03, { duration: 300, easing: Easing.inOut(Easing.sin) }),
          withTiming(1.0, { duration: 300, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.6, { duration: 300, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 300, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      );
    } else {
      pulseScale.value = withTiming(1, { duration: 200 });
      pulseOpacity.value = withTiming(0, { duration: 200 });
    }
  }, [time, isActive, pulseScale, pulseOpacity]);

  const cardAnim = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const glowAnim = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.clockContainer,
        isActive && styles.activeClock,
        isBerserk && styles.berserkClock,
        cardAnim,
      ]}
    >
      {/* Red glow overlay for low time */}
      <Animated.View style={[styles.lowTimeGlow, glowAnim]} />

      <Text style={styles.clockLabel}>{label}</Text>
      <Text
        style={[
          styles.clockTime,
          size === 'small' && styles.clockTimeSmall,
          time <= 10 && styles.lowTime,
        ]}
      >
        {formatTime(time)}
      </Text>
      <TouchableOpacity
        onPress={onBerserk}
        style={[styles.berserkBadge, isBerserk && styles.berserkActive]}
        activeOpacity={0.7}
      >
        <Text style={[styles.berserkText, isBerserk && styles.berserkActiveText]}>
          {isBerserk ? '⚡ BERSERK' : '⚡ Berserk'}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── Main component ─────────────────────────────────────────────────────────
export const ClockDisplay: React.FC<ClockDisplayProps> = ({
  size = 'large',
}) => {
  const {
    whiteClock,
    blackClock,
    currentTurn,
    isRunning,
    timeControl,
    setTimeControl,
    toggleBerserk,
    startClock,
    stopClock,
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
      {/* Time control pills */}
      <View style={styles.timeControlRow}>
        {(['Bullet', 'Blitz', 'Rapid'] as TimeControl[]).map(control => (
          <TouchableOpacity
            key={control}
            style={[
              styles.timeControlButton,
              timeControl === control && styles.timeControlActive,
            ]}
            onPress={() => setTimeControl(control)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.timeControlText,
                timeControl === control && styles.timeControlTextActive,
              ]}
            >
              {control}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Clocks row */}
      <View style={styles.clocksRow}>
        <ClockCard
          label="White"
          time={whiteClock.remainingTime}
          isActive={isWhiteActive}
          isBerserk={whiteClock.isBerserk}
          onBerserk={() => toggleBerserk('white')}
          size={size}
        />

        {/* Control buttons */}
        <View style={styles.controls}>
          <TouchableOpacity style={styles.controlBtn} onPress={startClock} activeOpacity={0.7}>
            <Text style={styles.controlBtnText}>▶</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} onPress={stopClock} activeOpacity={0.7}>
            <Text style={styles.controlBtnText}>⏸</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} onPress={resetClock} activeOpacity={0.7}>
            <Text style={styles.controlBtnText}>↺</Text>
          </TouchableOpacity>
        </View>

        <ClockCard
          label="Black"
          time={blackClock.remainingTime}
          isActive={isBlackActive}
          isBerserk={blackClock.isBerserk}
          onBerserk={() => toggleBerserk('black')}
          size={size}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
    backgroundColor: colors.background.cream,
  },
  // ─── Time control pills ─────────────────────────────
  timeControlRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  timeControlButton: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.background.cream,
  },
  timeControlActive: {
    backgroundColor: colors.primary.slate,
  },
  timeControlText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text.muted,
    letterSpacing: 0.3,
  },
  timeControlTextActive: {
    color: colors.text.cream,
  },
  // ─── Clocks ──────────────────────────────────────────
  clocksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clockContainer: {
    flex: 1,
    padding: spacing.base,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    backgroundColor: colors.background.cream,
    overflow: 'hidden',
    ...shadows.soft,
  },
  activeClock: {
    backgroundColor: colors.accent.teal,
    borderColor: colors.accent.teal,
    // Pop effect
    shadowColor: colors.accent.teal,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  berserkClock: {
    borderColor: colors.accent.coral,
    borderWidth: 3,
  },
  lowTimeGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.accent.coral,
    borderRadius: borderRadius.lg,
  },
  clockLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text.muted,
    marginBottom: 4,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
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
  // ─── Berserk badge ──────────────────────────────────
  berserkBadge: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.accent.coral,
    backgroundColor: 'transparent',
  },
  berserkActive: {
    backgroundColor: colors.accent.coral,
  },
  berserkText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.accent.coral,
    letterSpacing: 0.3,
  },
  berserkActiveText: {
    color: colors.background.cream,
  },
  // ─── Controls ────────────────────────────────────────
  controls: {
    flexDirection: 'column',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  controlBtn: {
    width: minTouchSize,
    height: minTouchSize,
    borderWidth: 2,
    borderColor: colors.border.slate,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.cream,
  },
  controlBtnText: {
    fontSize: 16,
  },
});
