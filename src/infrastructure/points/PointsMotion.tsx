import { useEffect, type ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MOTION_SPRINGS, MOTION_TIMINGS } from '../motion';

const MAX_STAGGER_INDEX = 8;
const STAGGER_STEP_MS = 35;

export interface StaggeredRowProps {
  readonly index: number;
  readonly reduceMotion: boolean;
  readonly fromTranslateY?: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children: ReactNode;
}

export function StaggeredRow({
  index,
  reduceMotion,
  fromTranslateY = 10,
  style,
  testID,
  children,
}: StaggeredRowProps) {
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const translateY = useSharedValue(reduceMotion ? 0 : fromTranslateY);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 1;
      translateY.value = 0;
      return;
    }
    const delayMs = Math.min(index, MAX_STAGGER_INDEX) * STAGGER_STEP_MS;
    opacity.value = withDelay(
      delayMs,
      withTiming(1, {
        duration: MOTION_TIMINGS.cardFade.durationMs,
        easing: Easing.out(Easing.cubic),
      }),
    );
    translateY.value = withDelay(delayMs, withSpring(0, MOTION_SPRINGS.snappy));
  }, [index, reduceMotion, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

export interface RotatingChevronProps {
  readonly expanded: boolean;
  readonly reduceMotion: boolean;
  readonly style?: StyleProp<TextStyle>;
}

export function RotatingChevron({ expanded, reduceMotion, style }: RotatingChevronProps) {
  const rotation = useSharedValue(expanded ? 180 : 0);

  useEffect(() => {
    const target = expanded ? 180 : 0;
    if (reduceMotion) {
      rotation.value = target;
      return;
    }
    rotation.value = withSpring(target, MOTION_SPRINGS.snappy);
  }, [expanded, reduceMotion, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Text style={style}>▼</Text>
    </Animated.View>
  );
}

export interface HorizontalEdgeFadeProps {
  readonly side: 'left' | 'right';
  readonly visible: boolean;
  readonly color: string;
  readonly width?: number;
  readonly reduceMotion: boolean;
  readonly testID?: string;
}

export function HorizontalEdgeFade({
  side,
  visible,
  color,
  width = 48,
  reduceMotion,
  testID,
}: HorizontalEdgeFadeProps) {
  const opacity = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    const target = visible ? 1 : 0;
    if (reduceMotion) {
      opacity.value = target;
      return;
    }
    opacity.value = withTiming(target, {
      duration: MOTION_TIMINGS.modalFade.durationMs,
      easing: Easing.out(Easing.cubic),
    });
  }, [visible, reduceMotion, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const gradientId = `edge-fade-${side}`;
  const isLeft = side === 'left';

  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      style={[
        edgeFadeStyles.overlay,
        isLeft ? edgeFadeStyles.left : edgeFadeStyles.right,
        { width },
        animatedStyle,
      ]}
    >
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 10 10">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={color} stopOpacity={isLeft ? 1 : 0} />
            <Stop offset="0.55" stopColor={color} stopOpacity={isLeft ? 0.65 : 0.65} />
            <Stop offset="1" stopColor={color} stopOpacity={isLeft ? 0 : 1} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="10" height="10" fill={`url(#${gradientId})`} />
      </Svg>
    </Animated.View>
  );
}

const edgeFadeStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    zIndex: 2,
  },
  left: {
    left: 0,
  },
  right: {
    right: 0,
  },
});
