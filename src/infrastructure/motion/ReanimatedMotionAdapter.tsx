import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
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
  fromTranslateX = 0,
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
  const translateXValue = useSharedValue(shouldStartHidden ? fromTranslateX : 0);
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
        opacityValue.set(
          withSequence(withTiming(startOpacity, { duration: 0 }), withTiming(1, enterConfig)),
        );
      } else {
        opacityValue.set(withTiming(1, enterConfig));
      }

      if (fromScale !== 1) {
        const targetScale = spring ? withSpring(1, spring) : withTiming(1, enterConfig);
        scaleValue.set(
          resetStart
            ? withSequence(withTiming(fromScale, { duration: 0 }), targetScale)
            : targetScale,
        );
      } else {
        scaleValue.set(1);
      }

      if (fromTranslateX !== 0) {
        const targetX = spring ? withSpring(0, spring) : withTiming(0, enterConfig);
        translateXValue.set(
          resetStart
            ? withSequence(withTiming(fromTranslateX, { duration: 0 }), targetX)
            : targetX,
        );
      } else {
        translateXValue.set(0);
      }

      if (fromTranslateY !== 0) {
        const targetY = spring ? withSpring(0, spring) : withTiming(0, enterConfig);
        translateYValue.set(
          resetStart
            ? withSequence(withTiming(fromTranslateY, { duration: 0 }), targetY)
            : targetY,
        );
      } else {
        translateYValue.set(0);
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
      // Add a 1-frame buffer so the UI-thread exit finishes reaching opacity 0
      // before onExited unmounts the modal/overlay.
      const timer = setTimeout(() => {
        onExitedRef.current?.();
      }, resolvedExitDurationMs + 16);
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
      translateXValue.value = 0;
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
    fromTranslateX,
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
    translateXValue,
    translateYValue,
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
  onDragChange,
  onDragEnd,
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
    onUpdate: (event) => {
      onDragChange?.(event.translationX);
    },
    onDeactivate: (event) => {
      if (event.canceled) {
        onDragEnd?.(0, null);
        return;
      }
      if (event.translationX <= -thresholdPx) {
        onDragEnd?.(event.translationX, 'left');
        onSwipeLeft?.();
      } else if (event.translationX >= thresholdPx) {
        onDragEnd?.(event.translationX, 'right');
        onSwipeRight?.();
      } else {
        onDragEnd?.(event.translationX, null);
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

const GHOST_FADE_IN_MS = 75;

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
        scale.set(1);
        opacity.set(activeOpacity);
      } else {
        scale.set(0.9);
        opacity.set(0);
        scale.set(withSpring(1, MOTION_SPRINGS.snappy));
        opacity.set(withTiming(activeOpacity, { duration: GHOST_FADE_IN_MS }));
      }
    },
    [x, y, scale, opacity],
  );

  // Direct 1:1 finger tracking avoids per-frame spring churn and rubber-band lag on touch devices.
  const move = useCallback(
    (nextX: number, nextY: number, _reduceMotion: boolean) => {
      x.set(nextX);
      y.set(nextY);
    },
    [x, y],
  );

  return useMemo(
    () => ({ x, y, scale, opacity, start, move }),
    [x, y, scale, opacity, start, move],
  );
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

export interface AnimatedGlideProps {
  readonly x: number;
  readonly y: number;
  readonly durationMs?: number;
  readonly fadeInDurationMs?: number;
  readonly reduceMotion?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

const DEFAULT_GLIDE_DURATION_MS = 60;
const DEFAULT_GLIDE_FADE_IN_MS = 70;

export function AnimatedGlide({
  x,
  y,
  durationMs = DEFAULT_GLIDE_DURATION_MS,
  fadeInDurationMs = DEFAULT_GLIDE_FADE_IN_MS,
  reduceMotion = false,
  style,
  children,
}: AnimatedGlideProps) {
  const tx = useSharedValue(x);
  const ty = useSharedValue(y);
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      tx.set(x);
      ty.set(y);
      if (reduceMotion) {
        opacity.set(1);
      } else {
        opacity.set(
          withTiming(1, {
            duration: fadeInDurationMs,
            easing: Easing.out(Easing.quad),
          }),
        );
      }
      return;
    }

    if (reduceMotion) {
      tx.set(x);
      ty.set(y);
      return;
    }

    const timingConfig = {
      duration: durationMs,
      easing: Easing.out(Easing.cubic),
    };
    tx.set(withTiming(x, timingConfig));
    ty.set(withTiming(y, timingConfig));
  }, [x, y, durationMs, fadeInDurationMs, reduceMotion, tx, ty, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: tx.value }, { translateY: ty.value }],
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

export interface OrbitalCarouselRenderItemProps {
  readonly index: number;
  readonly isCenter: boolean;
}

export interface OrbitalCarouselProps {
  readonly count: number;
  readonly selectedIndex: number;
  readonly itemSize: number;
  readonly orbitRadius: number;
  readonly stepPx?: number;
  readonly reduceMotion?: boolean;
  readonly onSelectIndex?: (index: number) => void;
  readonly renderItem: (props: OrbitalCarouselRenderItemProps) => ReactNode;
  readonly keyExtractor: (index: number) => string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

const ORBITAL_WHEEL_SPRING = {
  damping: 20,
  stiffness: 175,
  mass: 0.78,
} as const;

const ORBITAL_VELOCITY_PROJECTION = 0.08;
const ORBITAL_MAX_VELOCITY_STEPS = 1.25;

function normalizeWheelIndex(value: number, count: number): number {
  if (count <= 0) return 0;
  return ((value % count) + count) % count;
}

function shortestWheelDelta(fromIndex: number, toIndex: number, count: number): number {
  if (count <= 0) return 0;
  let diff = (toIndex - fromIndex) % count;
  if (diff > count / 2) diff -= count;
  if (diff <= -count / 2) diff += count;
  return diff;
}

interface OrbitalSlotProps {
  readonly index: number;
  readonly count: number;
  readonly itemSize: number;
  readonly orbitRadius: number;
  readonly wheelPos: SharedValue<number>;
  readonly isInteractive: boolean;
  readonly children: ReactNode;
}

function OrbitalSlot({
  index,
  count,
  itemSize,
  orbitRadius,
  wheelPos,
  isInteractive,
  children,
}: OrbitalSlotProps) {
  const animatedStyle = useAnimatedStyle(() => {
    if (count <= 1) {
      return {
        zIndex: 100,
        elevation: 12,
        opacity: 1,
        transform: [{ translateX: 0 }, { scale: 1 }],
      };
    }

    let rel = (((index - wheelPos.value) % count) + count) % count;
    if (rel > count / 2) rel -= count;

    const angle = (rel / count) * Math.PI * 2;
    const depth = (Math.cos(angle) + 1) / 2; // C∞ smooth: 1 at front, 0 at back

    const translateX = Math.sin(angle) * orbitRadius;
    const scale = 0.12 + 0.88 * Math.pow(depth, 3.05);
    const opacity = depth < 0.14 ? 0 : Math.pow(depth, 2.55);
    const zIndex = Math.round(depth * 100);
    const elevation = Math.round(depth * 12);

    return {
      zIndex,
      elevation,
      opacity,
      transform: [{ translateX }, { scale }],
    };
  }, [index, count, orbitRadius]);

  return (
    <Animated.View
      pointerEvents={isInteractive ? 'auto' : 'none'}
      style={[styles.orbitalSlot, { width: itemSize, height: itemSize }, animatedStyle]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Continuous UI-thread 3D orbital carousel supporting unbounded multi-item finger scrubbing,
 * velocity momentum, and automatic depth crossing (incoming sweeps in front while outgoing recedes behind).
 */
export function OrbitalCarousel({
  count,
  selectedIndex,
  itemSize,
  orbitRadius,
  stepPx = 115,
  reduceMotion = false,
  onSelectIndex,
  renderItem,
  keyExtractor,
  style,
  testID,
}: OrbitalCarouselProps) {
  const wheelPos = useSharedValue(selectedIndex);
  const dragStartPos = useSharedValue(selectedIndex);
  const dragStartTranslationX = useSharedValue(0);
  const lastReportedNormRef = useRef(selectedIndex);
  const isDraggingRef = useRef(false);
  const onSelectIndexRef = useRef(onSelectIndex);

  useEffect(() => {
    onSelectIndexRef.current = onSelectIndex;
  }, [onSelectIndex]);

  const reportIndex = useCallback(
    (rawIndex: number) => {
      if (count <= 1) return;
      const norm = normalizeWheelIndex(rawIndex, count);
      if (norm !== lastReportedNormRef.current) {
        lastReportedNormRef.current = norm;
        onSelectIndexRef.current?.(norm);
      }
    },
    [count],
  );

  useEffect(() => {
    // Skip redundant springs when `selectedIndex` matches what our own gesture just committed.
    if (selectedIndex === lastReportedNormRef.current) return;
    lastReportedNormRef.current = selectedIndex;
    if (isDraggingRef.current || count <= 1) return;

    const currentRounded = Math.round(wheelPos.value);
    const currentNorm = normalizeWheelIndex(currentRounded, count);
    const delta = shortestWheelDelta(currentNorm, selectedIndex, count);
    if (delta === 0) return;

    const target = currentRounded + delta;
    wheelPos.set(reduceMotion ? target : withSpring(target, ORBITAL_WHEEL_SPRING));
  }, [selectedIndex, count, reduceMotion, wheelPos]);

  const panGesture = usePanGesture({
    enabled: count > 1,
    activeOffsetX: [-PAN_ACTIVATION_OFFSET_PX, PAN_ACTIVATION_OFFSET_PX],
    runOnJS: true,
    onActivate: (event) => {
      isDraggingRef.current = true;
      cancelAnimation(wheelPos);
      dragStartPos.set(wheelPos.value);
      dragStartTranslationX.set(event.translationX);
    },
    onUpdate: (event) => {
      const deltaX = event.translationX - dragStartTranslationX.value;
      const nextPos = dragStartPos.value - deltaX / stepPx;
      wheelPos.set(nextPos);
    },
    onDeactivate: (event) => {
      isDraggingRef.current = false;
      const velocitySteps = event.canceled
        ? 0
        : Math.max(
            -ORBITAL_MAX_VELOCITY_STEPS,
            Math.min(
              ORBITAL_MAX_VELOCITY_STEPS,
              (-event.velocityX * ORBITAL_VELOCITY_PROJECTION) / stepPx,
            ),
          );
      const target = Math.round(wheelPos.value + velocitySteps);
      wheelPos.set(reduceMotion ? target : withSpring(target, ORBITAL_WHEEL_SPRING));
      reportIndex(target);
    },
    onFinalize: () => {
      isDraggingRef.current = false;
    },
  });

  const indices = Array.from({ length: count }, (_, i) => i);

  return (
    <GestureDetector gesture={panGesture}>
      <View testID={testID} style={[styles.orbitalStage, style]}>
        {indices.map((idx) => {
          const rel = shortestWheelDelta(selectedIndex, idx, count);
          const isInteractive = rel === 0 || rel === -1 || rel === 1;
          return (
            <OrbitalSlot
              key={keyExtractor(idx)}
              index={idx}
              count={count}
              itemSize={itemSize}
              orbitRadius={orbitRadius}
              wheelPos={wheelPos}
              isInteractive={isInteractive}
            >
              {renderItem({ index: idx, isCenter: idx === selectedIndex })}
            </OrbitalSlot>
          );
        })}
      </View>
    </GestureDetector>
  );
}

export interface AnimatedOutcomeConfettiDotProps {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly color: string;
  readonly delay: number;
  readonly reduceMotion: boolean;
}

export function AnimatedOutcomeConfettiDot({
  x,
  y,
  size,
  color,
  delay,
  reduceMotion,
}: AnimatedOutcomeConfettiDotProps) {
  const progress = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(1);
      return;
    }
    progress.set(
      withDelay(delay, withSpring(1, { damping: 11, stiffness: 130, mass: 0.7 })),
    );
  }, [delay, progress, reduceMotion]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateX: x * progress.value },
      { translateY: y * progress.value },
      { scale: 0.4 + 0.6 * progress.value },
      { rotate: `${progress.value * 45}deg` },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: 3,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

export interface AnimatedOutcomeEmblemProps {
  readonly variant: 'win' | 'loss' | 'draw';
  readonly reduceMotion: boolean;
  readonly children: ReactNode;
}

export function AnimatedOutcomeEmblem({
  variant,
  reduceMotion,
  children,
}: AnimatedOutcomeEmblemProps) {
  const scale = useSharedValue(reduceMotion ? 1 : 0.4);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      scale.set(1);
      shakeX.set(0);
      return;
    }
    if (variant === 'win') {
      scale.set(
        withSequence(
          withSpring(1.16, { damping: 9, stiffness: 200 }),
          withRepeat(
            withSequence(
              withTiming(1.06, { duration: 650, easing: Easing.inOut(Easing.ease) }),
              withTiming(1.0, { duration: 650, easing: Easing.inOut(Easing.ease) }),
            ),
            -1,
            true,
          ),
        ),
      );
      return;
    }
    if (variant === 'loss') {
      scale.set(withSpring(1, { damping: 15, stiffness: 180 }));
      shakeX.set(
        withDelay(
          180,
          withSequence(
            withTiming(-9, { duration: 65 }),
            withTiming(9, { duration: 65 }),
            withTiming(-6, { duration: 65 }),
            withTiming(6, { duration: 65 }),
            withTiming(0, { duration: 65 }),
          ),
        ),
      );
      return;
    }
    scale.set(withSpring(1, { damping: 12, stiffness: 150 }));
  }, [reduceMotion, scale, shakeX, variant]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateX: shakeX.value }],
  }));

  return <Animated.View style={animStyle}>{children}</Animated.View>;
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
  orbitalStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  orbitalSlot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
