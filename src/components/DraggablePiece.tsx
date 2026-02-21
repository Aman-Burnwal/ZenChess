import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { colors } from '../theme';

const hapticOptions = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const triggerHaptic = () => {
  ReactNativeHapticFeedback.trigger('impactMedium', hapticOptions);
};

const triggerSuccess = () => {
  ReactNativeHapticFeedback.trigger('notificationSuccess', hapticOptions);
};

const triggerError = () => {
  ReactNativeHapticFeedback.trigger('notificationError', hapticOptions);
};

interface PieceProps {
  piece: React.ReactNode;
  x: number;
  y: number;
  size: number;
  onMove: (from: string, to: string) => boolean;
  fromSquare: string;
  boardSize: number;
  /** When true, all drag interaction is blocked (e.g. puzzle solve mode) */
  disabled?: boolean;
}

const FILE_LABELS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

const getSquareName = (x: number, y: number): string => {
  const file = FILE_LABELS[Math.floor(x)];
  const rank = 8 - Math.floor(y);
  return `${file}${rank}`;
};

export const DraggablePiece: React.FC<PieceProps> = ({
  piece,
  x,
  y,
  size,
  onMove,
  fromSquare,
  boardSize,
  disabled = false,
}) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const isActive = useSharedValue(false);
  const shakeX = useSharedValue(0);

  const squareSize = boardSize / 8;

  const handleDragEnd = (currentX: number, currentY: number) => {
    const newSquareX = Math.floor(currentX / squareSize);
    const newSquareY = Math.floor(currentY / squareSize);

    const clampedX = Math.max(0, Math.min(7, newSquareX));
    const clampedY = Math.max(0, Math.min(7, newSquareY));

    const toSquare = getSquareName(clampedX, clampedY);
    const isValidMove = onMove(fromSquare, toSquare);

    if (isValidMove && toSquare !== fromSquare) {
      scale.value = withSpring(1, { damping: 15, stiffness: 200 });
      translateX.value = withSpring(0, { damping: 15, stiffness: 200 });
      translateY.value = withSpring(0, { damping: 15, stiffness: 200 });
      triggerSuccess();
    } else {
      translateX.value = withSpring(0, { damping: 10, stiffness: 300 });
      translateY.value = withSpring(0, { damping: 10, stiffness: 300 });
      scale.value = withTiming(1.1, { duration: 50 });
      setTimeout(() => {
        scale.value = withTiming(0.9, { duration: 50 });
      }, 50);
      setTimeout(() => {
        scale.value = withTiming(1.1, { duration: 50 });
      }, 100);
      setTimeout(() => {
        scale.value = withSpring(1, { damping: 15, stiffness: 200 });
      }, 150);
      shakeX.value = withTiming(10, { duration: 50 });
      setTimeout(() => {
        shakeX.value = withTiming(-10, { duration: 50 });
      }, 50);
      setTimeout(() => {
        shakeX.value = withTiming(10, { duration: 50 });
      }, 100);
      setTimeout(() => {
        shakeX.value = withTiming(-10, { duration: 50 });
      }, 150);
      setTimeout(() => {
        shakeX.value = withTiming(0, { duration: 50 });
      }, 200);
      triggerError();
    }
  };

  const panGesture = Gesture.Pan()
    .enabled(!disabled)
    .onStart(() => {
      isActive.value = true;
      scale.value = withSpring(1.2, { damping: 15, stiffness: 200 });
      startX.value = x;
      startY.value = y;
      runOnJS(triggerHaptic)();
    })
    .onUpdate(event => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
    })
    .onEnd(() => {
      isActive.value = false;
      const currentX = startX.value + translateX.value;
      const currentY = startY.value + translateY.value;
      runOnJS(handleDragEnd)(currentX, currentY);
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value + shakeX.value },
        { translateY: translateY.value },
        { scale: scale.value },
      ],
      zIndex: isActive.value ? 100 : 1,
    };
  });

  const shadowStyle = useAnimatedStyle(() => {
    return {
      shadowOffset: { width: 0, height: isActive.value ? 12 : 4 },
      shadowOpacity: isActive.value ? 0.3 : 0.5,
      shadowRadius: isActive.value ? 16 : 4,
    };
  });

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        style={[
          styles.pieceContainer,
          {
            left: x,
            top: y,
            width: size,
            height: size,
          },
          animatedStyle,
          shadowStyle,
        ]}
      >
        {piece}
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  pieceContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    elevation: 8,
  },
});
