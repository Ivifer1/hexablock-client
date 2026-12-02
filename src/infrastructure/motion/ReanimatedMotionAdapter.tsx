import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MOTION_SPRINGS, MOTION_TIMINGS } from './presets';
import type {
  AnimatedFadeProps,
  AnimatedPulseProps,
  AnimatedScaleProps,
  IMotionAdapter,
  MotionRootProps,
  SwipeableSurfaceProps,
} from './types';

const DEFAULT_PULSE_FROM_SCALE = 0.92;
const DEFAULT_FADE_FROM_OPACITY = 0.72;
const DEFAULT_SWIPE_THRESHOLD_PX = 28;
const PAN_ACTIVATION_OFFSET_PX = 10;

function ReanimatedRoot({ children, style }: MotionRootProps) {
  return (
    <GestureHandlerRootView style={[styles.root, style]}>
      {children}
    </GestureHandlerRootView>
  );
}

function ReanimatedScale({
  scale,
  translateX = 0,
  spring = MOTION_SPRINGS.tileSelection,
  reduceMotion = false,
  style,
  testID,
  children,
}: AnimatedScaleProps) {
  const scaleValue = useSharedValue(scale);
  const translateXValue = useSharedValue(translateX);

  useEffect(() => {
    if (reduceMotion) {
      scaleValue.value = scale;
      translateXValue.value = translateX;
      return;
    }
    scaleValue.value = withSpring(scale, spring);
    translateXValue.value = withSpring(translateX, spring);
  }, [scale, translateX, spring, reduceMotion, scaleValue, translateXValue]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateXValue.value }, { scale: scaleValue.value }],
  }));

  return (
    <Animated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

function ReanimatedPulse({
  triggerKey,
  fromScale = DEFAULT_PULSE_FROM_SCALE,
  spring = MOTION_SPRINGS.corePulse,
  reduceMotion = false,
  style,
  testID,
  children,
}: AnimatedPulseProps) {
  const scaleValue = useSharedValue(1);
  const prevKeyRef = useRef(triggerKey);

  useEffect(() => {
    if (prevKeyRef.current === triggerKey) return;
    prevKeyRef.current = triggerKey;

    if (reduceMotion) {
      scaleValue.value = 1;
      return;
    }

    scaleValue.value = fromScale;
    scaleValue.value = withSpring(1, spring);
  }, [triggerKey, fromScale, spring, reduceMotion, scaleValue]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleValue.value }],
  }));

  return (
    <Animated.View testID={testID} style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

function ReanimatedFade({
  triggerKey,
  visible = true,
  onExited,
  fromOpacity = DEFAULT_FADE_FROM_OPACITY,
  fromScale = 1,
  durationMs = MOTION_TIMINGS.cardFade.durationMs,
  animateOnMount = false,
  reduceMotion = false,
  style,
  testID,
  children,
}: AnimatedFadeProps) {
  const shouldStartHidden = !visible || (animateOnMount && !reduceMotion);
  const opacityValue = useSharedValue(shouldStartHidden ? fromOpacity : 1);
  const scaleValue = useSharedValue(shouldStartHidden ? fromScale : 1);
  const prevKeyRef = useRef(triggerKey);
  const prevVisibleRef = useRef(visible);
  const hasMountedRef = useRef(false);
  const onExitedRef = useRef(onExited);

  useEffect(() => {
    onExitedRef.current = onExited;
  }, [onExited]);

  useEffect(() => {
    const enterConfig = {
      duration: durationMs,
      easing: Easing.out(Easing.cubic),
    };
    const exitDurationMs = Math.max(120, Math.round(durationMs * 0.65));
    const exitConfig = {
      duration: exitDurationMs,
      easing: Easing.in(Easing.cubic),
    };

    if (!visible) {
      prevVisibleRef.current = false;
      if (reduceMotion) {
        opacityValue.value = fromOpacity;
        scaleValue.value = fromScale;
        onExitedRef.current?.();
        return;
      }
      opacityValue.value = withTiming(fromOpacity, exitConfig);
      if (fromScale !== 1) {
        scaleValue.value = withTiming(fromScale, exitConfig);
      }
      const timer = setTimeout(() => {
        onExitedRef.current?.();
      }, exitDurationMs);
      return () => {
        clearTimeout(timer);
      };
    }

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevVisibleRef.current = true;
      if (animateOnMount && !reduceMotion) {
        opacityValue.value = withTiming(1, enterConfig);
        if (fromScale !== 1) {
          scaleValue.value = withTiming(1, enterConfig);
        }
      }
      return;
    }

    const becameVisible = !prevVisibleRef.current;
    prevVisibleRef.current = true;

    if (!becameVisible && prevKeyRef.current === triggerKey) return;
    prevKeyRef.current = triggerKey;

    if (reduceMotion) {
      opacityValue.value = 1;
      scaleValue.value = 1;
      return;
    }

    opacityValue.value = fromOpacity;
    opacityValue.value = withTiming(1, enterConfig);
    if (fromScale !== 1) {
      scaleValue.value = fromScale;
      scaleValue.value = withTiming(1, enterConfig);
    } else {
      scaleValue.value = 1;
    }
  }, [
    triggerKey,
    visible,
    fromOpacity,
    fromScale,
    durationMs,
    animateOnMount,
    reduceMotion,
    opacityValue,
    scaleValue,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacityValue.value,
    transform: [{ scale: scaleValue.value }],
  }));

  return (
    <Animated.View
      testID={testID}
      needsOffscreenAlphaCompositing
      style={[style, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

function ReanimatedSwipeable({
  onSwipeLeft,
  onSwipeRight,
  enabled = true,
  thresholdPx = DEFAULT_SWIPE_THRESHOLD_PX,
  style,
  testID,
  children,
}: SwipeableSurfaceProps) {
  const panGesture = usePanGesture({
    enabled,
    activeOffsetX: [-PAN_ACTIVATION_OFFSET_PX, PAN_ACTIVATION_OFFSET_PX],
    runOnJS: true,
    onDeactivate: (event) => {
      if (event.canceled) return;
      if (event.translationX <= -thresholdPx) {
        onSwipeLeft?.();
      } else if (event.translationX >= thresholdPx) {
        onSwipeRight?.();
      }
    },
  });

  return (
    <GestureDetector gesture={panGesture}>
      <View testID={testID} style={style}>
        {children}
      </View>
    </GestureDetector>
  );
}

/**
 * Concrete motion adapter backed by react-native-reanimated and react-native-gesture-handler.
 * Isolated to this module so all other files remain decoupled from third-party animation APIs.
 */
export const reanimatedMotionAdapter: IMotionAdapter = {
  Root: ReanimatedRoot,
  Scale: ReanimatedScale,
  Pulse: ReanimatedPulse,
  Fade: ReanimatedFade,
  Swipeable: ReanimatedSwipeable,
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
