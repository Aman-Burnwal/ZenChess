import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, { Path, Defs, RadialGradient, Stop } from 'react-native-svg';
import { colors } from '../theme';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FLAME_SIZE = 52;
const STREAK_THRESHOLD = 3;

// ---------------------------------------------------------------------------
// Flame SVG paths (drawn in 52×60 viewport)
// ---------------------------------------------------------------------------

// Outer flame — deep orange/red
const OUTER_FLAME =
  'M26 2 C26 2 14 14 10 26 C6 38 10 46 16 50 C14 44 18 40 22 44 C18 36 22 28 26 22 C30 28 34 36 30 44 C34 40 38 44 36 50 C42 46 46 38 42 26 C38 14 26 2 26 2Z';

// Inner flame — amber/yellow — slightly smaller, centred lower
const INNER_FLAME =
  'M26 14 C26 14 20 22 18 30 C16 38 20 44 24 46 C22 42 24 38 26 36 C28 38 30 42 28 46 C32 44 36 38 34 30 C32 22 26 14 26 14Z';

// Core glow — near-white centre
const CORE_FLAME =
  'M26 26 C26 26 22 32 22 37 C22 41 24 44 26 44 C28 44 30 41 30 37 C30 32 26 26 26 26Z';

// ---------------------------------------------------------------------------
// AnimatedSvg
// ---------------------------------------------------------------------------

const AnimatedSvg = Animated.createAnimatedComponent(Svg);

// ---------------------------------------------------------------------------
// StreakFlame
// ---------------------------------------------------------------------------

interface StreakFlameProps {
  streak: number;
}

export const StreakFlame: React.FC<StreakFlameProps> = ({ streak }) => {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (streak < STREAK_THRESHOLD) return;

    // Scale pulse: 1.0 → 1.12 → 1.0, 900 ms cycle
    scale.value = withRepeat(
      withSequence(
        withTiming(1.12, {
          duration: 450,
          easing: Easing.inOut(Easing.sin),
        }),
        withTiming(1.0, {
          duration: 450,
          easing: Easing.inOut(Easing.sin),
        }),
      ),
      -1, // loop forever
      false,
    );

    // Opacity flicker: 1.0 → 0.78 → 1.0, 600 ms cycle
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.78, {
          duration: 300,
          easing: Easing.inOut(Easing.quad),
        }),
        withTiming(1.0, {
          duration: 300,
          easing: Easing.inOut(Easing.quad),
        }),
      ),
      -1,
      false,
    );

    return () => {
      // Reset when streak drops below threshold
      scale.value = 1;
      opacity.value = 1;
    };
  }, [streak, scale, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  if (streak < STREAK_THRESHOLD) {
    return null;
  }

  return (
    <View style={styles.wrapper} pointerEvents="none">
      <Animated.View style={[styles.container, animatedStyle]}>
        <AnimatedSvg
          width={FLAME_SIZE}
          height={FLAME_SIZE * (60 / 52)}
          viewBox="0 0 52 60"
        >
          <Defs>
            <RadialGradient
              id="flameGrad"
              cx="50%"
              cy="70%"
              r="50%"
              fx="50%"
              fy="70%"
            >
              <Stop offset="0%" stopColor="#FFF9C4" stopOpacity="1" />
              <Stop offset="40%" stopColor="#FFD600" stopOpacity="1" />
              <Stop offset="80%" stopColor="#FF6D00" stopOpacity="1" />
              <Stop offset="100%" stopColor="#BF360C" stopOpacity="1" />
            </RadialGradient>
          </Defs>

          {/* Outer flame — deep orange shadow */}
          <Path d={OUTER_FLAME} fill="#BF360C" opacity={0.85} />
          {/* Mid flame — orange */}
          <Path d={OUTER_FLAME} fill="#FF6D00" opacity={0.9} />
          {/* Inner flame — gradient amber */}
          <Path d={INNER_FLAME} fill="url(#flameGrad)" />
          {/* Core glow */}
          <Path d={CORE_FLAME} fill="#FFFDE7" opacity={0.95} />
        </AnimatedSvg>

        {/* Streak count badge */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{streak}</Text>
        </View>
      </Animated.View>

      {/* Label */}
      <Text style={styles.label}>day streak</Text>
    </View>
  );
};

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    bottom: -2,
    right: -8,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary.slate,
    borderWidth: 2,
    borderColor: colors.background.cream,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: colors.background.cream,
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 14,
  },
  label: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '700',
    color: colors.text.slate,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
});
