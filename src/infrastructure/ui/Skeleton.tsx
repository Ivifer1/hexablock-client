import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from '../motion';
import { RADIUS, blendHex, type Theme } from '../theme';

export interface SkeletonProps {
  readonly width?: DimensionValue;
  readonly height: number;
  readonly radius?: number;
  readonly color?: string;
  readonly theme?: Theme;
  readonly isDark?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

const PULSE_MIN_OPACITY = 0.42;
const PULSE_MAX_OPACITY = 0.92;
const REDUCED_MOTION_OPACITY = 0.7;
const PULSE_HALF_CYCLE_MS = 700;

function resolveSkeletonColor(
  color: string | undefined,
  theme: Theme | undefined,
  isDark: boolean,
): string {
  if (color) {
    return color;
  }
  if (theme) {
    return blendHex(
      theme.surfaceSubdued,
      theme.borderDefault,
      isDark ? 0.55 : 0.75,
    );
  }
  return isDark ? '#2B3445' : '#E2E8F0';
}

/**
 * Reusable theme-aware Skeleton placeholder with reduced-motion support.
 * Uses opacity-only animation with zero elevation so Android never renders
 * rectangular shadow boxes during fade/pulse frames.
 */
export function Skeleton({
  width = '100%',
  height,
  radius = RADIUS.md,
  color,
  theme,
  isDark = false,
  style,
  testID,
}: SkeletonProps) {
  const reduceMotion = useReducedMotion();
  const [opacity] = useState(
    () => new Animated.Value(reduceMotion ? REDUCED_MOTION_OPACITY : PULSE_MAX_OPACITY),
  );

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(REDUCED_MOTION_OPACITY);
      return undefined;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: PULSE_MIN_OPACITY,
          duration: PULSE_HALF_CYCLE_MS,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: PULSE_MAX_OPACITY,
          duration: PULSE_HALF_CYCLE_MS,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity, reduceMotion]);

  const backgroundColor = resolveSkeletonColor(color, theme, isDark);

  return (
    <Animated.View
      testID={testID}
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor,
          opacity,
        },
        style,
      ]}
    />
  );
}
