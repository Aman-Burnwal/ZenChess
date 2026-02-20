import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useZenModeStore } from '../stores/zenModeStore';

export const Timer: React.FC = () => {
  const { remainingTime, totalTime, isTimerRunning } = useZenModeStore();
  const progress = useSharedValue(1);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    progress.value = withTiming(remainingTime / totalTime, { duration: 300 });
  }, [remainingTime, totalTime, progress]);

  useEffect(() => {
    if (isTimerRunning) {
      intervalRef.current = setInterval(() => {
        useZenModeStore.setState(state => {
          if (state.remainingTime <= 0) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            return { remainingTime: 0, isTimerRunning: false };
          }
          return { remainingTime: state.remainingTime - 1 };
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
  }, [isTimerRunning]);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      width: `${progress.value * 100}%`,
    };
  });

  return (
    <View style={styles.container}>
      <View style={styles.progressBackground}>
        <Animated.View style={[styles.progressBar, animatedStyle]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 4,
  },
  progressBackground: {
    flex: 1,
    backgroundColor: '#2D3142',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#4ECDC4',
  },
});
