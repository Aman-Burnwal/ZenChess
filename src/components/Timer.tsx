import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useZenModeStore } from '../stores/zenModeStore';

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const Timer: React.FC = () => {
  const {
    totalTime,
    isTimerRunning,
    whiteTime,
    blackTime,
    currentTimerTurn,
    tick,
  } = useZenModeStore();

  const progress = useSharedValue(1);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeTime = currentTimerTurn === 'w' ? whiteTime : blackTime;
  const currentTurn = currentTimerTurn === 'w' ? 'white' : 'black';

  useEffect(() => {
    progress.value = withTiming(activeTime / totalTime, { duration: 300 });
  }, [activeTime, totalTime, progress]);

  // Use a ref so the interval always calls the latest tick without
  // re-creating itself on every turn switch (avoids 1-second gap).
  const tickRef = useRef(tick);
  useEffect(() => { tickRef.current = tick; });

  useEffect(() => {
    if (isTimerRunning) {
      intervalRef.current = setInterval(() => {
        tickRef.current();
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
  // Only re-create the interval when the running state actually changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimerRunning]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      width: `${progress.value * 100}%`,
    };
  });

  const isLowTime = activeTime <= 30;

  return (
    <View style={styles.container}>
      {/* White's time */}
      <View
        style={[
          styles.playerTimeRow,
          currentTurn === 'white' && styles.activeTimeRow,
          isLowTime && currentTurn === 'white' && styles.lowTimeRow,
        ]}
      >
        <Text
          style={[
            styles.playerLabel,
            { color: currentTurn === 'white' ? '#F59E0B' : '#6B7280' },
          ]}
        >
          White
        </Text>
        <Text
          style={[
            styles.timeText,
            currentTurn === 'white' && styles.activeTime,
            isLowTime && currentTurn === 'white' && styles.lowTime,
          ]}
        >
          {formatTime(whiteTime)}
        </Text>
      </View>

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBackground}>
          <Animated.View
            style={[
              styles.progressBar,
              animatedStyle,
              isLowTime && styles.lowProgress,
            ]}
          />
        </View>
      </View>

      {/* Black's time */}
      <View
        style={[
          styles.playerTimeRow,
          currentTurn === 'black' && styles.activeTimeRow,
          isLowTime && currentTurn === 'black' && styles.lowTimeRow,
        ]}
      >
        <Text
          style={[
            styles.playerLabel,
            { color: currentTurn === 'black' ? '#F59E0B' : '#6B7280' },
          ]}
        >
          Black
        </Text>
        <Text
          style={[
            styles.timeText,
            currentTurn === 'black' && styles.activeTime,
            isLowTime && currentTurn === 'black' && styles.lowTime,
          ]}
        >
          {formatTime(blackTime)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerTimeRow: {
    flexDirection: 'column',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 12,
    minWidth: 90,
  },
  playerLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  timeText: {
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
    color: '#1F2937',
  },
  activeTimeRow: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  activeTime: {
    color: '#10B981',
  },
  lowTimeRow: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  lowTime: {
    color: '#EF4444',
  },
  progressContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  progressBackground: {
    height: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 2,
  },
  lowProgress: {
    backgroundColor: '#EF4444',
  },
});
