import { useMemo } from 'react';
import {
  PanResponder,
  Platform,
  type GestureResponderEvent,
  type PanResponderInstance,
} from 'react-native';

/**
 * Standardized drag-and-drop visual & interaction constants shared across all
 * HexaBlock game modes (Hexa Lines, Hexa Sort, Hexa Fit, Hexa Merge) so every
 * variant feels identical in lift distance, ghost sizing, and opacity.
 */
export const STANDARD_DRAG_FINGER_OFFSET_Y = Platform.OS === 'web' ? 0 : 48;
export const STANDARD_DRAG_GHOST_SIZE = 92;
export const STANDARD_DRAG_GHOST_HALF_SIZE = STANDARD_DRAG_GHOST_SIZE / 2;
export const STANDARD_DRAG_GHOST_OPACITY = 0.84;

export interface BoardTouchPreviewOptions {
  readonly enabled: boolean;
  readonly onMeasureBoard: () => void;
  readonly resolveCoord: (pageX: number, pageY: number) => { readonly q: number; readonly r: number } | null;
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
