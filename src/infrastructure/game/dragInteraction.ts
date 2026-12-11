import { useMemo } from 'react';
import {
  PanResponder,
  Platform,
  type GestureResponderEvent,
  type PanResponderInstance,
} from 'react-native';
import { axialToPixel } from './HexTileSvg';

/**
 * Standardized drag-and-drop visual & interaction constants shared across all
 * HexaBlock game modes (Hexa Lines, Hexa Sort, Hexa Fit, Hexa Merge) so every
 * variant feels identical in lift distance, ghost sizing, and opacity.
 */
export const STANDARD_DRAG_FINGER_OFFSET_Y = Platform.OS === 'web' ? 0 : 48;
export const STANDARD_DRAG_GHOST_SIZE = 92;
export const STANDARD_DRAG_GHOST_HALF_SIZE = STANDARD_DRAG_GHOST_SIZE / 2;
export const STANDARD_DRAG_GHOST_OPACITY = 0.84;
export const DRAG_ACTIVATION_DISTANCE = 8;

export interface BoardBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface AxialCellOffset {
  readonly q: number;
  readonly r: number;
}

export function isPointInsideBounds(
  pageX: number,
  pageY: number,
  bounds: BoardBounds | null,
): boolean {
  if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
    return false;
  }
  return (
    pageX >= bounds.x &&
    pageX <= bounds.x + bounds.width &&
    pageY >= bounds.y &&
    pageY <= bounds.y + bounds.height
  );
}

/**
 * Computes the visual bounding-box centroid of a multi-cell piece in SVG pixel
 * coordinates so dragging aligns the piece center (not cell (0,0)) with the
 * lifted finger/cursor position.
 */
export function computePieceCentroidSvgOffset(
  cells: readonly AxialCellOffset[],
  hexSize: number,
): { readonly x: number; readonly y: number } {
  if (cells.length === 0) {
    return { x: 0, y: 0 };
  }
  const pixels = cells.map((cell) => axialToPixel(cell.q, cell.r, hexSize));
  const minX = Math.min(...pixels.map((p) => p.x));
  const maxX = Math.max(...pixels.map((p) => p.x));
  const minY = Math.min(...pixels.map((p) => p.y));
  const maxY = Math.max(...pixels.map((p) => p.y));
  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  };
}

export interface PieceDragResponderCallbacks<TKey = number> {
  readonly slotIndex: TKey;
  readonly isSelected: boolean;
  readonly onSelectPiece: (key: TKey) => void;
  readonly onRotatePiece: (key: TKey) => void;
  readonly onDragStart: (key: TKey, pageX: number, pageY: number) => void;
  readonly onDragMove: (key: TKey, pageX: number, pageY: number) => void;
  readonly onDragEnd: (key: TKey, pageX: number, pageY: number) => void;
}

/**
 * Creates a stable PanResponder controller (stored once in useState and updated
 * via setCallbacks) shared by Hexa Lines and Hexa Fit trays. Distinguishes taps
 * (select or rotate if already selected) from drags (>= 8px) and prevents parent
 * ScrollViews from stealing an active drag.
 */
export function createStablePieceDragController<TKey = number>(
  initial: PieceDragResponderCallbacks<TKey>,
) {
  let callbacks = initial;
  let hasDragged = false;
  let wasSelectedOnGrant = false;
  let lastX = 0;
  let lastY = 0;

  const finishDrag = (fallbackX: number, fallbackY: number) => {
    if (!hasDragged) return;
    hasDragged = false;
    const dropX = fallbackX || lastX;
    const dropY = fallbackY || lastY;
    callbacks.onDragEnd(callbacks.slotIndex, dropX, dropY);
  };

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_evt, gestureState) =>
      Math.hypot(gestureState.dx, gestureState.dy) >= DRAG_ACTIVATION_DISTANCE,
    onPanResponderTerminationRequest: () => !hasDragged,
    onPanResponderGrant: (evt) => {
      hasDragged = false;
      wasSelectedOnGrant = callbacks.isSelected;
      lastX = evt.nativeEvent.pageX;
      lastY = evt.nativeEvent.pageY;
      if (!wasSelectedOnGrant) {
        callbacks.onSelectPiece(callbacks.slotIndex);
      }
    },
    onPanResponderMove: (evt, gestureState) => {
      const x = gestureState.moveX || evt.nativeEvent.pageX;
      const y = gestureState.moveY || evt.nativeEvent.pageY;
      lastX = x;
      lastY = y;

      if (!hasDragged) {
        if (Math.hypot(gestureState.dx, gestureState.dy) < DRAG_ACTIVATION_DISTANCE) {
          return;
        }
        hasDragged = true;
        callbacks.onDragStart(callbacks.slotIndex, x, y);
      }

      callbacks.onDragMove(callbacks.slotIndex, x, y);
    },
    onPanResponderRelease: (evt, gestureState) => {
      if (!hasDragged) {
        if (wasSelectedOnGrant) {
          callbacks.onRotatePiece(callbacks.slotIndex);
        }
        wasSelectedOnGrant = false;
        return;
      }
      wasSelectedOnGrant = false;
      finishDrag(
        gestureState.moveX || evt.nativeEvent.pageX,
        gestureState.moveY || evt.nativeEvent.pageY,
      );
    },
    onPanResponderTerminate: (evt, gestureState) => {
      wasSelectedOnGrant = false;
      finishDrag(
        gestureState.moveX || evt.nativeEvent.pageX,
        gestureState.moveY || evt.nativeEvent.pageY,
      );
    },
  });

  return {
    panHandlers: panResponder.panHandlers,
    setCallbacks(next: PieceDragResponderCallbacks<TKey>) {
      callbacks = next;
    },
  };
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

/**
 * Reusable PanResponder hook enabling direct press-and-hold / slide preview
 * on any game board: touching or dragging across the board displays the
 * selected piece/stack placement shadow, releasing over a cell places it,
 * and dragging off the board cancels cleanly.
 */
export function useBoardTouchPreview({
  enabled,
  onMeasureBoard,
  resolveCoord,
  onPreview,
  onClearPreview,
  onCommit,
}: BoardTouchPreviewOptions): PanResponderInstance {
  return useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => enabled,
        onStartShouldSetPanResponderCapture: () => enabled,
        onMoveShouldSetPanResponder: () => enabled,
        onMoveShouldSetPanResponderCapture: () => enabled,
        onPanResponderGrant: (evt: GestureResponderEvent) => {
          onMeasureBoard();
          const liftedY = evt.nativeEvent.pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
          const coord = resolveCoord(evt.nativeEvent.pageX, liftedY);
          if (coord) {
            onPreview(coord.q, coord.r);
          } else {
            onClearPreview();
          }
        },
        onPanResponderMove: (evt: GestureResponderEvent) => {
          const liftedY = evt.nativeEvent.pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
          const coord = resolveCoord(evt.nativeEvent.pageX, liftedY);
          if (coord) {
            onPreview(coord.q, coord.r);
          } else {
            onClearPreview();
          }
        },
        onPanResponderRelease: (evt: GestureResponderEvent) => {
          const liftedY = evt.nativeEvent.pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
          const coord = resolveCoord(evt.nativeEvent.pageX, liftedY);
          if (coord) {
            onCommit(coord.q, coord.r);
          } else {
            onClearPreview();
          }
        },
        onPanResponderTerminate: () => {
          onClearPreview();
        },
      }),
    [enabled, onMeasureBoard, resolveCoord, onPreview, onClearPreview, onCommit],
  );
}
