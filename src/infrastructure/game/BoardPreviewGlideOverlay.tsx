import { memo, useMemo, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { AnimatedGlide } from '../motion';
import type { Theme } from '../theme';
import { HexPreviewTileSvg } from './HexTileSvg';

export interface PreviewGlideCell {
  readonly x: number;
  readonly y: number;
  readonly isValid: boolean;
}

export interface BoardPreviewController {
  readonly setCells: (cells: readonly PreviewGlideCell[]) => void;
  readonly clear: () => void;
  readonly subscribe: (listener: (cells: readonly PreviewGlideCell[]) => void) => () => void;
  readonly getSnapshot: () => readonly PreviewGlideCell[];
}

const EMPTY_PREVIEW_CELLS: readonly PreviewGlideCell[] = [];

function createBoardPreviewController(): BoardPreviewController {
  let current: readonly PreviewGlideCell[] = EMPTY_PREVIEW_CELLS;
  const listeners = new Set<(cells: readonly PreviewGlideCell[]) => void>();

  const notify = (next: readonly PreviewGlideCell[]) => {
    current = next;
    for (const listener of listeners) {
      listener(next);
    }
  };

  return {
    setCells(cells) {
      notify(cells);
    },
    clear() {
      if (current.length === 0) return;
      notify(EMPTY_PREVIEW_CELLS);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return current;
    },
  };
}

/**
 * Stable imperative channel for live drag-preview highlights.
 * Updating preview cells notifies ONLY the tiny overlay component, preventing
 * top-level screen / App re-renders from stalling touch frames while dragging
 * over large boards.
 */
export function useBoardPreviewController(): BoardPreviewController {
  return useMemo(() => createBoardPreviewController(), []);
}

export interface BoardPreviewGlideOverlayProps {
  readonly cells: readonly PreviewGlideCell[];
  readonly drawRadius: number;
  readonly scale: number;
  readonly theme: Theme;
  readonly reduceMotion?: boolean;
}

const GLIDE_DURATION_MS = 28;
const GLIDE_FADE_IN_MS = 45;
const BOX_PADDING_RADIUS_FACTOR = 1.25;

/**
 * Shared, variant-agnostic placement shadow overlay.
 *
 * Renders only the tight bounding box of the active preview cells and glides
 * crisply between hex positions on the UI thread via AnimatedGlide, staying in
 * sync with the finger and avoiding full-board SVG reconciliation.
 */
export const BoardPreviewGlideOverlay = memo(function BoardPreviewGlideOverlay({
  cells,
  drawRadius,
  scale,
  theme,
  reduceMotion = false,
}: BoardPreviewGlideOverlayProps) {
  if (cells.length === 0) {
    return null;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const cell of cells) {
    if (cell.x < minX) minX = cell.x;
    if (cell.x > maxX) maxX = cell.x;
    if (cell.y < minY) minY = cell.y;
    if (cell.y > maxY) maxY = cell.y;
  }

  const padding = drawRadius * BOX_PADDING_RADIUS_FACTOR;
  const anchorX = (minX + maxX) / 2;
  const anchorY = (minY + maxY) / 2;
  const svgW = maxX - minX + padding * 2;
  const svgH = maxY - minY + padding * 2;
  const boxW = svgW * scale;
  const boxH = svgH * scale;
  const left = anchorX * scale - boxW / 2;
  const top = anchorY * scale - boxH / 2;

  return (
    <View testID="board-preview-overlay" pointerEvents="none" style={styles.root}>
      <AnimatedGlide
        x={left}
        y={top}
        durationMs={GLIDE_DURATION_MS}
        fadeInDurationMs={GLIDE_FADE_IN_MS}
        reduceMotion={reduceMotion}
        style={[styles.box, { width: boxW, height: boxH }]}
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${svgW} ${svgH}`}>
          {cells.map((cell, index) => (
            <HexPreviewTileSvg
              key={index}
              cx={cell.x - anchorX + svgW / 2}
              cy={cell.y - anchorY + svgH / 2}
              radius={drawRadius}
              isValid={cell.isValid}
              theme={theme}
            />
          ))}
        </Svg>
      </AnimatedGlide>
    </View>
  );
});

export interface LiveBoardPreviewOverlayProps {
  readonly controller?: BoardPreviewController;
  readonly fallbackCells: readonly PreviewGlideCell[];
  readonly drawRadius: number;
  readonly scale: number;
  readonly theme: Theme;
  readonly reduceMotion?: boolean;
}

const noopSubscribe = () => () => {};
const getEmptySnapshot = () => EMPTY_PREVIEW_CELLS;

/**
 * Isolated subscriber that renders live drag previews from a BoardPreviewController
 * without causing the parent board or screen to re-render on hex crossings.
 */
export const LiveBoardPreviewOverlay = memo(function LiveBoardPreviewOverlay({
  controller,
  fallbackCells,
  drawRadius,
  scale,
  theme,
  reduceMotion = false,
}: LiveBoardPreviewOverlayProps) {
  const liveCells = useSyncExternalStore(
    controller ? controller.subscribe : noopSubscribe,
    controller ? controller.getSnapshot : getEmptySnapshot,
    controller ? controller.getSnapshot : getEmptySnapshot,
  );

  const activeCells = liveCells.length > 0 ? liveCells : fallbackCells;

  return (
    <BoardPreviewGlideOverlay
      cells={activeCells}
      drawRadius={drawRadius}
      scale={scale}
      theme={theme}
      reduceMotion={reduceMotion}
    />
  );
});

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  box: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
