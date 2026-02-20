import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import {
  GestureHandlerRootView,
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { GameBoard } from './src/components/GameBoard';
import { Timer } from './src/components/Timer';
import { MoveHistoryPanel } from './src/components/MoveHistoryPanel';
import { AnalysisPanel } from './src/components/AnalysisPanel';
import { useChessLogic } from './src/hooks/useChessLogic';
import { useZenModeStore } from './src/stores/zenModeStore';
import { colors } from './src/theme';

const getPiecesFromFen = (fen: string) => {
  const pieceMap: Record<string, string> = {
    P: 'p',
    N: 'n',
    B: 'b',
    R: 'r',
    Q: 'q',
    K: 'k',
    p: 'p',
    n: 'n',
    b: 'b',
    r: 'r',
    q: 'q',
    k: 'k',
  };

  const ranks = fen.split(' ')[0].split('/');
  const pieces: { type: string; color: 'white' | 'black'; square: string }[] =
    [];
  const fileLabels = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  ranks.forEach((rankStr, rankIndex) => {
    let fileIndex = 0;
    for (const char of rankStr) {
      if (/\d/.test(char)) {
        fileIndex += parseInt(char, 10);
      } else {
        const file = fileLabels[fileIndex];
        const rankNum = 8 - rankIndex;
        const square = `${file}${rankNum}`;
        const color = char === char.toUpperCase() ? 'white' : 'black';
        pieces.push({
          type: pieceMap[char],
          color,
          square,
        });
        fileIndex++;
      }
    }
  });

  return pieces;
};

function GameScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { board, move } = useChessLogic();
  const { isZenMode } = useZenModeStore();

  const panelHeight = useSharedValue(0);
  const activePanel = useSharedValue<'none' | 'analysis' | 'history'>('none');
  const swipeOffset = useSharedValue(0);

  const pieces = useMemo(() => getPiecesFromFen(board), [board]);

  const handleSwipeUp = useCallback(() => {
    activePanel.value = 'analysis';
    panelHeight.value = withSpring(screenWidth * 0.6, {
      damping: 15,
      stiffness: 150,
    });
  }, [screenWidth, activePanel, panelHeight]);

  const handleSwipeDown = useCallback(() => {
    activePanel.value = 'history';
    panelHeight.value = withSpring(screenWidth * 0.5, {
      damping: 15,
      stiffness: 150,
    });
  }, [screenWidth, activePanel, panelHeight]);

  const closePanel = useCallback(() => {
    activePanel.value = 'none';
    panelHeight.value = withSpring(0, { damping: 15, stiffness: 150 });
  }, [activePanel, panelHeight]);

  const swipeGesture = Gesture.Pan()
    .onUpdate(event => {
      if (event.velocityY < -500 && activePanel.value === 'none') {
        swipeOffset.value = Math.min(0, event.translationY);
      } else if (event.velocityY > 500 && activePanel.value === 'none') {
        swipeOffset.value = Math.max(0, event.translationY);
      } else if (activePanel.value !== 'none') {
        if (event.translationY > 50) {
          swipeOffset.value = event.translationY - 50;
        }
      }
    })
    .onEnd(event => {
      if (activePanel.value === 'none') {
        if (event.velocityY < -500 && Math.abs(event.translationY) > 50) {
          runOnJS(handleSwipeUp)();
        } else if (event.velocityY > 500 && Math.abs(event.translationY) > 50) {
          runOnJS(handleSwipeDown)();
        }
      } else {
        if (event.translationY > 100 || event.velocityY > 500) {
          runOnJS(closePanel)();
        }
      }
      swipeOffset.value = withTiming(0, { duration: 200 });
    });

  const panelAnimatedStyle = useAnimatedStyle(() => {
    return {
      height: panelHeight.value,
      opacity: panelHeight.value > 0 ? 1 : 0,
    };
  });

  const timerAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: withTiming(isZenMode ? 1 : 1, { duration: 200 }),
      transform: [{ translateY: isZenMode ? 0 : 0 }],
    };
  });

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <GestureDetector gesture={swipeGesture}>
        <View style={styles.content}>
          {isZenMode && (
            <Animated.View style={[styles.timerContainer, timerAnimatedStyle]}>
              <Timer />
            </Animated.View>
          )}
          <View style={styles.boardContainer}>
            <GameBoard pieces={pieces} onMove={move} />
          </View>
        </View>
      </GestureDetector>

      <Animated.View style={[styles.panelContainer, panelAnimatedStyle]}>
        {activePanel.value === 'analysis' && <AnalysisPanel />}
        {activePanel.value === 'history' && <MoveHistoryPanel />}
      </Animated.View>
    </View>
  );
}

function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <GameScreen />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background.cream,
  },
  content: {
    flex: 1,
  },
  timerContainer: {
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  boardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  panelContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background.cream,
    borderTopWidth: 2,
    borderTopColor: colors.border.slate,
  },
});

export default App;
