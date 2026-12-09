import { useEffect, useState } from 'react';
import {
  PanResponder,
  Platform,
  type GestureResponderEvent,
  type PanResponderInstance,
} from 'react-native';

/**
 * Standardized drag-and-drop visual & interaction constants shared across all
 * HexaBlock game modes (Hexa Lines, Hexa Sort, Hexa Fit, Hexa Relic) so every
 * variant feels identical in lift distance, ghost sizing, and opacity.
 */
export const STANDARD_DRAG_FINGER_OFFSET_Y = Platform.OS === 'web' ? 0 : 48;
export const STANDARD_DRAG_GHOST_SIZE = 92;
export const STANDARD_DRAG_GHOST_HALF_SIZE = STANDARD_DRAG_GHOST_SIZE / 2;
export const STANDARD_DRAG_GHOST_OPACITY = 0.84;

export interface BoardBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface MeasurableBoardNode {
  readonly getBoundingClientRect?: () => {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
  readonly measure?: (
    cb: (
      x: number,
      y: number,
      width: number,
      height: number,
      pageX: number,
      pageY: number,
    ) => void,
  ) => void;
  readonly measureInWindow?: (
    cb: (x: number, y: number, width: number, height: number) => void,
  ) => void;
}

/**
 * Measures a board wrapper node in page coordinates consistently across Web
 * (synchronous `getBoundingClientRect` + scroll offset so first tap never
 * misses) and Native (`measure` pageX/pageY so Android status-bar insets match
 * `evt.nativeEvent.pageY` / `gestureState.moveY` with zero vertical drift).
 */
export function measureBoardNode(
  node: MeasurableBoardNode | null,
  onBounds: (bounds: BoardBounds) => void,
): void {
  if (!node) return;
  if (Platform.OS === 'web' && typeof node.getBoundingClientRect === 'function') {
    const rect = node.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const scrollX = typeof window !== 'undefined' ? window.scrollX || 0 : 0;
      const scrollY = typeof window !== 'undefined' ? window.scrollY || 0 : 0;
      onBounds({
        x: rect.left + scrollX,
        y: rect.top + scrollY,
        width: rect.width,
        height: rect.height,
      });
    }
    return;
  }
  if (typeof node.measure === 'function') {
    node.measure((_x, _y, width, height, pageX, pageY) => {
      if (width > 0 && height > 0) {
        onBounds({ x: pageX, y: pageY, width, height });
      }
    });
    return;
  }
  node.measureInWindow?.((x, y, width, height) => {
    if (width > 0 && height > 0) {
      onBounds({ x, y, width, height });
    }
  });
}

export interface BoardTouchPreviewOptions {
  readonly enabled: boolean;
  readonly onMeasureBoard: () => void;
  readonly resolveCoord: (
    pageX: number,
    pageY: number,
  ) => { readonly q: number; readonly r: number } | null;
  readonly onPreview: (q: number, r: number) => void;
  readonly onClearPreview: () => void;
  readonly onCommit: (q: number, r: number) => void;
}

function createStableBoardTouchPreview(initial: BoardTouchPreviewOptions) {
  let options = initial;
  let lastX = 0;
  let lastY = 0;
  let lastPreviewKey: string | null = null;

  const updatePreview = (x: number, y: number) => {
    const coord = options.resolveCoord(x, y);
    const nextKey = coord ? `${coord.q},${coord.r}` : null;
    if (nextKey === lastPreviewKey) {
      return;
    }
    lastPreviewKey = nextKey;
    if (coord) {
      options.onPreview(coord.q, coord.r);
    } else {
      options.onClearPreview();
    }
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => options.enabled,
    onStartShouldSetPanResponderCapture: () => options.enabled,
    onMoveShouldSetPanResponder: () => options.enabled,
    onMoveShouldSetPanResponderCapture: () => options.enabled,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (evt: GestureResponderEvent) => {
      options.onMeasureBoard();
      lastPreviewKey = null;
      lastX = evt.nativeEvent.pageX;
      lastY = evt.nativeEvent.pageY;
      updatePreview(lastX, lastY);
    },
    onPanResponderMove: (evt: GestureResponderEvent, gestureState) => {
      const x = gestureState.moveX || evt.nativeEvent.pageX || lastX;
      const y = gestureState.moveY || evt.nativeEvent.pageY || lastY;
      lastX = x;
      lastY = y;
      updatePreview(x, y);
    },
    onPanResponderRelease: (evt: GestureResponderEvent, gestureState) => {
      const x = gestureState.moveX || evt.nativeEvent.pageX || lastX;
      const y = gestureState.moveY || evt.nativeEvent.pageY || lastY;
      lastPreviewKey = null;
      const coord = options.resolveCoord(x, y);
      if (coord) {
        options.onCommit(coord.q, coord.r);
      } else {
        options.onClearPreview();
      }
    },
    onPanResponderTerminate: () => {
      lastPreviewKey = null;
      options.onClearPreview();
    },
  });

  return {
    panResponder,
    setOptions(next: BoardTouchPreviewOptions) {
      options = next;
    },
  };
}

/**
 * Reusable PanResponder hook enabling direct press-and-hold / slide preview
 * on any game board: touching or dragging across the board displays the
 * selected piece/stack placement shadow, releasing over a cell places it,
 * and dragging off the board cancels cleanly.
 */
export function useBoardTouchPreview(options: BoardTouchPreviewOptions): PanResponderInstance {
  const [controller] = useState(() => createStableBoardTouchPreview(options));

  useEffect(() => {
    controller.setOptions(options);
  }, [controller, options]);

  return controller.panResponder;
}
