import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { MOTION_SPRINGS, MOTION_TIMINGS } from './presets';
import type {
  AnimatedFadeProps,
  AnimatedPulseProps,
  AnimatedScaleProps,
  AnimatedTilePopProps,
  AnimatedTileSlideProps,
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
  translateY = 0,
  opacity,
  initialScale,
  initialTranslateY,
  spring = MOTION_SPRINGS.tileSelection,
  reduceMotion = false,
  style,
  testID,
  children,
}: AnimatedScaleProps) {
  const scaleValue = useSharedValue(
    reduceMotion ? scale : (initialScale ?? scale),
  );
  const translateXValue = useSharedValue(translateX);
  const translateYValue = useSharedValue(
    reduceMotion ? translateY : (initialTranslateY ?? translateY),
  );
  const opacityValue = useSharedValue(opacity ?? 1);

  useEffect(() => {
    const targetOpacity = opacity ?? 1;
    if (reduceMotion) {
      scaleValue.value = scale;
      translateXValue.value = translateX;
      translateYValue.value = translateY;
      opacityValue.value = targetOpacity;
      return;
    }
    scaleValue.value = withSpring(scale, spring);
    translateXValue.value = withSpring(translateX, spring);
    translateYValue.value = withSpring(translateY, spring);
    if (opacity !== undefined) {
      opacityValue.value = withTiming(targetOpacity, {
        duration: MOTION_TIMINGS.modalFade.durationMs,
        easing: Easing.out(Easing.cubic),
      });
    }
  }, [
    scale,
    translateX,
    translateY,
    opacity,
    spring,
    reduceMotion,
    scaleValue,
    translateXValue,
    translateYValue,
    opacityValue,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacityValue.value,
    transform: [
      { translateX: translateXValue.value },
      { translateY: translateYValue.value },
      { scale: scaleValue.value },
    ],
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
  fromTranslateY = 0,
  retriggerFromOpacity,
  spring,
  durationMs = MOTION_TIMINGS.cardFade.durationMs,
  exitDurationMs,
  exitScale,
  exitTranslateY,
  animateOnMount = false,
  reduceMotion = false,
  style,
  testID,
  children,
}: AnimatedFadeProps) {
  const shouldStartHidden = !visible || (animateOnMount && !reduceMotion);
  const opacityValue = useSharedValue(shouldStartHidden ? fromOpacity : 1);
  const scaleValue = useSharedValue(shouldStartHidden ? fromScale : 1);
  const translateYValue = useSharedValue(shouldStartHidden ? fromTranslateY : 0);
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
    const resolvedExitDurationMs =
      exitDurationMs ?? Math.max(120, Math.round(durationMs * 0.65));
    const exitConfig = {
      duration: resolvedExitDurationMs,
      easing: Easing.out(Easing.quad),
    };
    const targetExitScale = exitScale ?? fromScale;
    const targetExitTranslateY = exitTranslateY ?? fromTranslateY;

    const animateIn = (startOpacity: number, resetStart: boolean) => {
      if (resetStart) {
        opacityValue.value = startOpacity;
      }
      opacityValue.value = withTiming(1, enterConfig);

      if (fromScale !== 1) {
        if (resetStart) {
          scaleValue.value = fromScale;
        }
        scaleValue.value = spring
          ? withSpring(1, spring)
          : withTiming(1, enterConfig);
      } else {
        scaleValue.value = 1;
      }

      if (fromTranslateY !== 0) {
        if (resetStart) {
          translateYValue.value = fromTranslateY;
        }
        translateYValue.value = spring
          ? withSpring(0, spring)
          : withTiming(0, enterConfig);
      } else {
        translateYValue.value = 0;
      }
    };

    if (!visible) {
      prevVisibleRef.current = false;
      if (reduceMotion) {
        opacityValue.value = fromOpacity;
        scaleValue.value = targetExitScale;
        translateYValue.value = targetExitTranslateY;
        onExitedRef.current?.();
        return;
      }
      opacityValue.value = withTiming(fromOpacity, exitConfig);
      if (targetExitScale !== 1) {
        scaleValue.value = withTiming(targetExitScale, exitConfig);
      }
      if (targetExitTranslateY !== 0) {
        translateYValue.value = withTiming(targetExitTranslateY, exitConfig);
      }
      const timer = setTimeout(() => {
        onExitedRef.current?.();
      }, resolvedExitDurationMs);
      return () => {
        clearTimeout(timer);
      };
    }

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      prevVisibleRef.current = true;
      if (animateOnMount && !reduceMotion) {
        animateIn(fromOpacity, false);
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
      translateYValue.value = 0;
      return;
    }

    const startOpacity = becameVisible
      ? fromOpacity
      : (retriggerFromOpacity ?? fromOpacity);
    animateIn(startOpacity, true);
  }, [
    triggerKey,
    visible,
    fromOpacity,
    fromScale,
    fromTranslateY,
    retriggerFromOpacity,
    spring,
    durationMs,
    exitDurationMs,
    exitScale,
    exitTranslateY,
    animateOnMount,
    reduceMotion,
    opacityValue,
    scaleValue,
    translateYValue,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacityValue.value,
    transform: [
      { translateY: translateYValue.value },
      { scale: scaleValue.value },
    ],
  }));

  return (
    <Animated.View
      testID={testID}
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

const GHOST_FOLLOW_SPRING = { damping: 24, stiffness: 360, mass: 0.45 } as const;
const GHOST_FADE_IN_MS = 110;

export interface DragGhostController {
  readonly x: SharedValue<number>;
  readonly y: SharedValue<number>;
  readonly scale: SharedValue<number>;
  readonly opacity: SharedValue<number>;
  readonly start: (x: number, y: number, activeOpacity: number, reduceMotion: boolean) => void;
  readonly move: (x: number, y: number, reduceMotion: boolean) => void;
}

export function useDragGhostController(): DragGhostController {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);

  const start = useCallback(
    (nextX: number, nextY: number, activeOpacity: number, reduceMotion: boolean) => {
      x.set(nextX);
      y.set(nextY);
      if (reduceMotion) {
        scale.set(1.04);
        opacity.set(activeOpacity);
      } else {
        scale.set(0.85);
        opacity.set(0);
        scale.set(withSpring(1.06, MOTION_SPRINGS.snappy));
        opacity.set(withTiming(activeOpacity, { duration: GHOST_FADE_IN_MS }));
      }
    },
    [x, y, scale, opacity],
  );

  const move = useCallback(
    (nextX: number, nextY: number, reduceMotion: boolean) => {
      if (reduceMotion) {
        x.set(nextX);
        y.set(nextY);
      } else {
        x.set(withSpring(nextX, GHOST_FOLLOW_SPRING));
        y.set(withSpring(nextY, GHOST_FOLLOW_SPRING));
      }
    },
    [x, y],
  );

  return { x, y, scale, opacity, start, move };
}

export interface AnimatedDragGhostProps {
  readonly controller: DragGhostController;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function AnimatedDragGhost({
  controller,
  offsetX,
  offsetY,
  style,
  children,
}: AnimatedDragGhostProps) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: controller.opacity.value,
    transform: [
      { translateX: controller.x.value - offsetX },
      { translateY: controller.y.value - offsetY },
      { scale: controller.scale.value },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

const DEFAULT_TILE_SLIDE_MS = 135;
const DEFAULT_TILE_POP_DELAY_MS = 105;
const DEFAULT_TILE_POP_PEAK_MS = 75;
const DEFAULT_TILE_POP_FADE_MS = 55;
const DEFAULT_TILE_EXIT_MS = 115;

export function AnimatedTileSlide({
  fromX,
  fromY,
  toX,
  toY,
  durationMs = DEFAULT_TILE_SLIDE_MS,
  reduceMotion = false,
  style,
  testID,
  children,
}: AnimatedTileSlideProps) {
  const translateX = useSharedValue(reduceMotion ? toX : fromX);
  const translateY = useSharedValue(reduceMotion ? toY : fromY);

  useEffect(() => {
    if (reduceMotion) {
      translateX.set(toX);
      translateY.set(toY);
      return;
    }

    const timingConfig = {
      duration: durationMs,
      easing: Easing.out(Easing.cubic),
    };
    translateX.set(fromX);
    translateY.set(fromY);
    translateX.set(withTiming(toX, timingConfig));
    translateY.set(withTiming(toY, timingConfig));
  }, [fromX, fromY, toX, toY, durationMs, reduceMotion, translateX, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return (
    <Animated.View testID={testID} pointerEvents="none" style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

export function AnimatedTilePop({
  x,
  y,
  fromScale = 0.25,
  peakScale = 1.12,
  toScale = 1,
  fromOpacity = 0,
  toOpacity = 1,
  delayMs = DEFAULT_TILE_POP_DELAY_MS,
  spring = MOTION_SPRINGS.snappy,
  reduceMotion = false,
  style,
  testID,
  children,
}: AnimatedTilePopProps) {
  const scale = useSharedValue(reduceMotion ? toScale : fromScale);
  const opacity = useSharedValue(reduceMotion ? toOpacity : fromOpacity);

  useEffect(() => {
    if (reduceMotion) {
      scale.set(toScale);
      opacity.set(toOpacity);
      return;
    }

    scale.set(fromScale);
    opacity.set(fromOpacity);
    const isExiting = toOpacity < fromOpacity || toScale < fromScale;
    opacity.set(
      withDelay(
        delayMs,
        withTiming(toOpacity, {
          duration: isExiting ? DEFAULT_TILE_EXIT_MS : DEFAULT_TILE_POP_FADE_MS,
          easing: isExiting ? Easing.in(Easing.quad) : Easing.out(Easing.quad),
        }),
      ),
    );
    if (isExiting) {
      scale.set(
        withDelay(
          delayMs,
          withTiming(toScale, {
            duration: DEFAULT_TILE_EXIT_MS,
            easing: Easing.in(Easing.cubic),
          }),
        ),
      );
      return;
    }

    scale.set(
      peakScale > toScale
        ? withDelay(
            delayMs,
            withSequence(
              withTiming(peakScale, {
                duration: DEFAULT_TILE_POP_PEAK_MS,
                easing: Easing.out(Easing.cubic),
              }),
              withSpring(toScale, spring),
            ),
          )
        : withDelay(delayMs, withSpring(toScale, spring)),
    );
  }, [
    fromScale,
    peakScale,
    toScale,
    fromOpacity,
    toOpacity,
    delayMs,
    spring,
    reduceMotion,
    scale,
    opacity,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: x }, { translateY: y }, { scale: scale.value }],
  }));

  return (
    <Animated.View testID={testID} pointerEvents="none" style={[style, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

export interface AnimatedArcFlightProps {
  readonly triggerKey: string;
  readonly startX: number;
  readonly startY: number;
  readonly endX: number;
  readonly endY: number;
  readonly arcHeight: number;
  readonly durationMs: number;
  readonly reduceMotion?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function AnimatedArcFlight({
  triggerKey,
  startX,
  startY,
  endX,
  endY,
  arcHeight,
  durationMs,
  reduceMotion = false,
  accessibilityLabel,
  style,
  children,
}: AnimatedArcFlightProps) {
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: durationMs,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [triggerKey, durationMs, progress, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    const t = progress.value;
    const arc = Math.sin(t * Math.PI) * arcHeight;
    const liftScale = 1 + Math.sin(t * Math.PI) * 0.14;
    const x = startX + (endX - startX) * t;
    const y = startY + (endY - startY) * t - arc;
    return {
      transform: [{ translateX: x }, { translateY: y }, { scale: liftScale }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel={accessibilityLabel}
      style={[style, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

export interface AnimatedClearPopProps {
  readonly triggerKey: string;
  readonly originX: number;
  readonly originY: number;
  readonly liftDistance: number;
  readonly durationMs: number;
  readonly keepScale?: boolean;
  readonly reduceMotion?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function AnimatedClearPop({
  triggerKey,
  originX,
  originY,
  liftDistance,
  durationMs,
  keepScale = false,
  reduceMotion = false,
  accessibilityLabel,
  style,
  children,
}: AnimatedClearPopProps) {
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: durationMs,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [triggerKey, durationMs, progress, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    const t = progress.value;
    // Brief pop-up swell in first 25%, then shrink and float gently while fading out
    const scale = keepScale
      ? 1
      : t < 0.25
        ? 1 + (t / 0.25) * 0.14
        : 1.14 - ((t - 0.25) / 0.75) * 0.56;
    const opacity = t < 0.2 ? 1 : Math.max(0, 1 - (t - 0.2) / 0.8);
    const y = originY - liftDistance * t;
    return {
      opacity,
      transform: [{ translateX: originX }, { translateY: y }, { scale }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel={accessibilityLabel}
      style={[style, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

export interface AnimatedDropInProps {
  readonly triggerKey: string;
  readonly originX: number;
  readonly originY: number;
  readonly dropHeight: number;
  readonly durationMs: number;
  readonly reduceMotion?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function AnimatedDropIn({
  triggerKey,
  originX,
  originY,
  dropHeight,
  durationMs,
  reduceMotion = false,
  accessibilityLabel,
  style,
  children,
}: AnimatedDropInProps) {
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(1);
      return;
    }
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: durationMs,
        easing: Easing.out(Easing.back(1.4)),
      }),
    );
  }, [triggerKey, durationMs, progress, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => {
    const t = progress.value;
    const clamped = Math.min(1, Math.max(0, t));
    const y = originY - dropHeight * (1 - clamped);
    const scale = 1.14 - 0.14 * t;
    const opacity = 0.65 + 0.35 * clamped;
    return {
      opacity,
      transform: [{ translateX: originX }, { translateY: y }, { scale }],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLabel={accessibilityLabel}
      style={[style, animatedStyle]}
    >
      {children}
    </Animated.View>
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
