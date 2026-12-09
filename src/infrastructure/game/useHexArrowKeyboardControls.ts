import { useEffect, useRef } from 'react';
import { HexDirection } from '../../domain/topology/hex-direction';

export type ArrowKey = 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown';

export interface ArrowKeyboardEventLike {
  readonly key: string;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly repeat?: boolean;
  readonly target?: {
    readonly tagName?: string;
    readonly isContentEditable?: boolean;
  } | null;
  preventDefault(): void;
}

export interface UseHexArrowKeyboardControlsOptions {
  readonly enabled: boolean;
  readonly onSlide: (direction: HexDirection) => void;
  readonly chordWindowMs?: number;
}

interface KeyboardWindowTarget {
  addEventListener(type: 'keydown' | 'keyup', listener: (event: ArrowKeyboardEventLike) => void): void;
  removeEventListener(type: 'keydown' | 'keyup', listener: (event: ArrowKeyboardEventLike) => void): void;
  addEventListener(type: 'blur', listener: () => void): void;
  removeEventListener(type: 'blur', listener: () => void): void;
}

export const DEFAULT_ARROW_CHORD_WINDOW_MS = 65;

const ARROW_KEYS = new Set<string>(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

function isArrowKey(key: string): key is ArrowKey {
  return ARROW_KEYS.has(key);
}

function isEditableTarget(target: ArrowKeyboardEventLike['target']): boolean {
  if (target?.isContentEditable) {
    return true;
  }
  const tagName = target?.tagName?.toUpperCase();
  return Boolean(tagName && EDITABLE_TAGS.has(tagName));
}

function resolveKeyboardWindow(): KeyboardWindowTarget | undefined {
  if (typeof globalThis === 'undefined' || !('window' in globalThis)) {
    return undefined;
  }
  const candidate = (globalThis as { readonly window?: unknown }).window;
  if (typeof candidate !== 'object' || candidate === null) {
    return undefined;
  }
  const target = candidate as Partial<KeyboardWindowTarget>;
  if (
    typeof target.addEventListener !== 'function' ||
    typeof target.removeEventListener !== 'function'
  ) {
    return undefined;
  }
  return target as KeyboardWindowTarget;
}

/**
 * Pure mapper from currently held arrow keys to one of the 6 pointy-top hex directions:
 * - ArrowRight -> EAST (→)
 * - ArrowLeft  -> WEST (←)
 * - ArrowRight + ArrowDown -> SOUTHEAST (↘)
 * - ArrowLeft  + ArrowUp   -> NORTHWEST (↖)
 * - ArrowRight + ArrowUp   -> NORTHEAST (↗)
 * - ArrowLeft  + ArrowDown -> SOUTHWEST (↙)
 */
export function resolveArrowChordDirection(
  pressed: ReadonlySet<ArrowKey>,
): HexDirection | null {
  const left = pressed.has('ArrowLeft');
  const right = pressed.has('ArrowRight');
  const up = pressed.has('ArrowUp');
  const down = pressed.has('ArrowDown');

  const horizontal = right && !left ? 1 : left && !right ? -1 : 0;
  const vertical = down && !up ? 1 : up && !down ? -1 : 0;

  if (horizontal === 1 && vertical === 0) return HexDirection.EAST;
  if (horizontal === -1 && vertical === 0) return HexDirection.WEST;
  if (horizontal === 1 && vertical === 1) return HexDirection.SOUTHEAST;
  if (horizontal === -1 && vertical === -1) return HexDirection.NORTHWEST;
  if (horizontal === 1 && vertical === -1) return HexDirection.NORTHEAST;
  if (horizontal === -1 && vertical === 1) return HexDirection.SOUTHWEST;
  return null;
}

/**
 * Infrastructure hook enabling 6-direction arrow-key controls (including
 * diagonal 2-key chords) on environments exposing a DOM window (Expo Web).
 * Uses a brief chord grace window for horizontal keys so diagonal presses
 * like (→ + ↓) never trigger an accidental horizontal slide first.
 */
export function useHexArrowKeyboardControls({
  enabled,
  onSlide,
  chordWindowMs = DEFAULT_ARROW_CHORD_WINDOW_MS,
}: UseHexArrowKeyboardControlsOptions): void {
  const onSlideRef = useRef(onSlide);

  useEffect(() => {
    onSlideRef.current = onSlide;
  }, [onSlide]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const eventTarget = resolveKeyboardWindow();
    if (!eventTarget) {
      return undefined;
    }

    const pressed = new Set<ArrowKey>();
    let pendingHorizontal: HexDirection.EAST | HexDirection.WEST | null = null;
    let pendingTimer: ReturnType<typeof setTimeout> | null = null;
    let chordConsumed = false;

    const clearPending = () => {
      if (pendingTimer !== null) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      pendingHorizontal = null;
    };

    const handleKeyDown = (event: ArrowKeyboardEventLike) => {
      if (!isArrowKey(event.key)) {
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || isEditableTarget(event.target)) {
        return;
      }

      event.preventDefault();
      if (event.repeat) {
        return;
      }

      pressed.add(event.key);
      if (chordConsumed) {
        return;
      }

      const direction = resolveArrowChordDirection(pressed);
      if (!direction) {
        clearPending();
        return;
      }

      const isDiagonal = direction !== HexDirection.EAST && direction !== HexDirection.WEST;
      if (isDiagonal) {
        clearPending();
        chordConsumed = true;
        onSlideRef.current(direction);
        return;
      }

      clearPending();
      pendingHorizontal = direction;
      pendingTimer = setTimeout(() => {
        const toFire = pendingHorizontal;
        clearPending();
        if (toFire && !chordConsumed) {
          chordConsumed = true;
          onSlideRef.current(toFire);
        }
      }, chordWindowMs);
    };

    const handleKeyUp = (event: ArrowKeyboardEventLike) => {
      if (!isArrowKey(event.key)) {
        return;
      }

      if (pendingHorizontal && !chordConsumed) {
        const toFire = pendingHorizontal;
        clearPending();
        chordConsumed = true;
        onSlideRef.current(toFire);
      }

      pressed.delete(event.key);
      if (pressed.size === 0) {
        clearPending();
        chordConsumed = false;
      }
    };

    const handleBlur = () => {
      clearPending();
      pressed.clear();
      chordConsumed = false;
    };

    eventTarget.addEventListener('keydown', handleKeyDown);
    eventTarget.addEventListener('keyup', handleKeyUp);
    eventTarget.addEventListener('blur', handleBlur);

    return () => {
      clearPending();
      pressed.clear();
      eventTarget.removeEventListener('keydown', handleKeyDown);
      eventTarget.removeEventListener('keyup', handleKeyUp);
      eventTarget.removeEventListener('blur', handleBlur);
    };
  }, [enabled, chordWindowMs]);
}
