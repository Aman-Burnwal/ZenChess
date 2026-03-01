import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

const hapticOptions = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

const triggerTapHaptic = () => {
  ReactNativeHapticFeedback.trigger('impactLight', hapticOptions);
};

interface TappablePieceProps {
  piece: React.ReactNode;
  x: number;
  y: number;
  width: number;
  height: number;
  square: string;
  isSelected: boolean;
  onTap: (square: string) => void;
  disabled?: boolean;
}

export const TappablePiece: React.FC<TappablePieceProps> = ({
  piece,
  x,
  y,
  width,
  height,
  square,
  isSelected,
  onTap,
  disabled = false,
}) => {
  const tapGesture = Gesture.Tap()
    .enabled(!disabled)
    .onEnd(() => {
      'worklet';
      runOnJS(triggerTapHaptic)();
      runOnJS(onTap)(square);
    });

  return (
    <GestureDetector gesture={tapGesture}>
      <View
        style={[
          styles.pieceContainer,
          {
            left: x,
            top: y,
            width,
            height,
          },
          isSelected && styles.selected,
          styles.pieceShadow,
        ]}
      >
        {piece}
      </View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  pieceContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  selected: {
    zIndex: 10,
  },
  pieceShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 6,
  },
});
