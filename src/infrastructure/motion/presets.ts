import { MOTION } from '../theme';
import type { MotionSpringConfig, MotionTimingConfig } from './types';

export const MOTION_SPRINGS: Readonly<
  Record<'tileSelection' | 'corePulse' | 'snappy' | 'gentle' | 'modal', MotionSpringConfig>
> = {
  tileSelection: {
    stiffness: 220,
    damping: 18,
    mass: 0.85,
  },
  corePulse: {
    stiffness: 220,
    damping: 16,
    mass: 0.8,
  },
  snappy: {
    stiffness: 300,
    damping: 22,
    mass: 0.8,
  },
  gentle: {
    stiffness: 150,
    damping: 18,
    mass: 1,
  },
  modal: {
    stiffness: 340,
    damping: 26,
    mass: 0.78,
  },
} as const;

export const MOTION_TIMINGS: Readonly<
  Record<
    'press' | 'selection' | 'cardFade' | 'screenTransition' | 'modalBackdrop' | 'modalFade' | 'modalExit',
    MotionTimingConfig
  >
> = {
  press: {
    durationMs: MOTION.pressMs,
  },
  selection: {
    durationMs: MOTION.selectionMs,
  },
  cardFade: {
    durationMs: Math.round(MOTION.selectionMs * 0.7),
  },
  screenTransition: {
    durationMs: MOTION.selectionMs,
  },
  modalBackdrop: {
    durationMs: 170,
  },
  modalFade: {
    durationMs: 150,
  },
  modalExit: {
    durationMs: 130,
  },
} as const;
