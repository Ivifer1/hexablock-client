import type { ComponentType, ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface MotionSpringConfig {
  readonly stiffness: number;
  readonly damping: number;
  readonly mass: number;
}

export interface MotionTimingConfig {
  readonly durationMs: number;
}

export interface MotionRootProps {
  readonly children: ReactNode;
  readonly style?: StyleProp<ViewStyle>;
}

export interface AnimatedScaleProps {
  readonly scale: number;
  readonly translateX?: number;
  readonly translateY?: number;
  readonly opacity?: number;
  readonly initialScale?: number;
  readonly initialTranslateY?: number;
  readonly spring?: MotionSpringConfig;
  readonly reduceMotion?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children: ReactNode;
}

export interface AnimatedPulseProps {
  readonly triggerKey: string;
  readonly fromScale?: number;
  readonly spring?: MotionSpringConfig;
  readonly reduceMotion?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children: ReactNode;
}

export interface AnimatedFadeProps {
  readonly triggerKey: string;
  readonly visible?: boolean;
  readonly onExited?: () => void;
  readonly fromOpacity?: number;
  readonly fromScale?: number;
  readonly fromTranslateX?: number;
  readonly fromTranslateY?: number;
  readonly retriggerFromOpacity?: number;
  readonly spring?: MotionSpringConfig;
  readonly durationMs?: number;
  readonly exitDurationMs?: number;
  readonly exitScale?: number;
  readonly exitTranslateY?: number;
  readonly animateOnMount?: boolean;
  readonly reduceMotion?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children: ReactNode;
}

export interface SwipeableSurfaceProps {
  readonly onSwipeLeft?: () => void;
  readonly onSwipeRight?: () => void;
  readonly onDragChange?: (translationX: number) => void;
  readonly onDragEnd?: (translationX: number, direction: 'left' | 'right' | null) => void;
  readonly enabled?: boolean;
  readonly thresholdPx?: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children: ReactNode;
}

export interface AnimatedTileSlideProps {
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly durationMs?: number;
  readonly reduceMotion?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children: ReactNode;
}

export interface AnimatedTilePopProps {
  readonly x: number;
  readonly y: number;
  readonly fromScale?: number;
  readonly peakScale?: number;
  readonly toScale?: number;
  readonly fromOpacity?: number;
  readonly toOpacity?: number;
  readonly delayMs?: number;
  readonly spring?: MotionSpringConfig;
  readonly reduceMotion?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
  readonly children: ReactNode;
}

/**
 * ISP-compliant adapter port for UI motion and gesture primitives inside infrastructure.
 * Screens and components depend on this contract rather than concrete animation packages.
 */
export interface IMotionAdapter {
  readonly Root: ComponentType<MotionRootProps>;
  readonly Scale: ComponentType<AnimatedScaleProps>;
  readonly Pulse: ComponentType<AnimatedPulseProps>;
  readonly Fade: ComponentType<AnimatedFadeProps>;
  readonly Swipeable: ComponentType<SwipeableSurfaceProps>;
}
