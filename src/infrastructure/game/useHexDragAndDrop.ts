import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import type { View } from 'react-native';
import {
  useDragGhostController,
  useReducedMotion,
  type DragGhostController,
} from '../motion';
import {
  useBoardPreviewController,
  type BoardPreviewController,
  type PreviewGlideCell,
} from './BoardPreviewGlideOverlay';
import {
  STANDARD_DRAG_FINGER_OFFSET_Y,
  STANDARD_DRAG_GHOST_OPACITY,
  measureBoardNode,
  type BoardBounds,
  type MeasurableBoardNode,
} from './dragInteraction';
import { axialToPixel, pixelToAxial } from './HexTileSvg';

export interface AxialOffset {
  readonly q: number;
  readonly r: number;
}

export interface BoardGridLayout {
  readonly viewWidth: number;
  readonly viewHeight: number;
  readonly hexSize: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly edgeMarginPx?: number;
}

export interface PreviewProjectionOptions {
  readonly anchorQ: number;
  readonly anchorR: number;
  readonly pieceCells: readonly AxialOffset[];
  readonly layout: BoardGridLayout;
  readonly isCellOnBoard: (q: number, r: number) => boolean;
  readonly isCellAvailable: (q: number, r: number) => boolean;
  readonly showOverhang?: boolean;
}

const DEFAULT_EDGE_MARGIN_PX = 16;
const SINGLE_CELL_OFFSETS: readonly AxialOffset[] = [{ q: 0, r: 0 }];

/**
 * Computes the bounding-box centroid of a piece's cells in SVG coordinates so
 * the dragged ghost center and the board target anchor align pixel-for-pixel.
 */
export function computePieceBoundingCentroid(
  pieceCells: readonly AxialOffset[],
  hexSize: number,
): { readonly x: number; readonly y: number } {
  if (pieceCells.length <= 1) {
    if (pieceCells.length === 0) return { x: 0, y: 0 };
    return axialToPixel(pieceCells[0].q, pieceCells[0].r, hexSize);
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const cell of pieceCells) {
    const { x, y } = axialToPixel(cell.q, cell.r, hexSize);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  };
}

/**
 * Converts a lifted page coordinate into a board axial coordinate `(q, r)`,
 * automatically compensating for multi-hex piece centroid offsets.
 * Shared across all hex-grid variants (Lines, Fit, Sort, Relic, etc.).
 */
export function resolveBoardAxialFromPage(
  pageX: number,
  liftedPageY: number,
  bounds: BoardBounds | null,
  layout: BoardGridLayout,
  pieceCells: readonly AxialOffset[] = SINGLE_CELL_OFFSETS,
): AxialOffset | null {
  if (!bounds || bounds.width <= 0 || bounds.height <= 0) {
    return null;
  }
  const margin = layout.edgeMarginPx ?? DEFAULT_EDGE_MARGIN_PX;
  const inside =
    pageX >= bounds.x - margin &&
    pageX <= bounds.x + bounds.width + margin &&
    liftedPageY >= bounds.y - margin &&
    liftedPageY <= bounds.y + bounds.height + margin;
  if (!inside) {
    return null;
  }

  const localX = ((pageX - bounds.x) / bounds.width) * layout.viewWidth;
  const localY = ((liftedPageY - bounds.y) / bounds.height) * layout.viewHeight;
  const centroid = computePieceBoundingCentroid(pieceCells, layout.hexSize);
  return pixelToAxial(
    localX - layout.offsetX - centroid.x,
    localY - layout.offsetY - centroid.y,
    layout.hexSize,
  );
}

/**
 * Projects a piece at `(anchorQ, anchorR)` into board-space preview shadow cells.
 * When `showOverhang` is true (default), overhanging cells outside the board
 * boundary are included in red so the player immediately sees why the piece
 * does not fit, as long as at least one cell touches the board.
 */
export function projectBoardPreviewCells({
  anchorQ,
  anchorR,
  pieceCells,
  layout,
  isCellOnBoard,
  isCellAvailable,
  showOverhang = true,
}: PreviewProjectionOptions): readonly PreviewGlideCell[] {
  if (pieceCells.length === 0) {
    return [];
  }

  let isValid = true;
  let hasAnyOnBoard = false;
  const targets: { readonly q: number; readonly r: number; readonly onBoard: boolean }[] = [];

  for (const offset of pieceCells) {
    const tq = anchorQ + offset.q;
    const tr = anchorR + offset.r;
    const onBoard = isCellOnBoard(tq, tr);
    if (onBoard) {
      hasAnyOnBoard = true;
    }
    if (!onBoard || !isCellAvailable(tq, tr)) {
      isValid = false;
    }
    targets.push({ q: tq, r: tr, onBoard });
  }

  if (!hasAnyOnBoard) {
    return [];
  }

  const result: PreviewGlideCell[] = [];
  for (const target of targets) {
    if (!showOverhang && !target.onBoard) {
      continue;
    }
    const px = axialToPixel(target.q, target.r, layout.hexSize);
    result.push({
      x: layout.offsetX + px.x,
      y: layout.offsetY + px.y,
      isValid,
    });
  }
  return result;
}

export interface UseHexDragAndDropConfig<TItem> {
  readonly layout: BoardGridLayout;
  readonly getPieceCells: (item: TItem) => readonly AxialOffset[];
  readonly isCellOnBoard: (q: number, r: number) => boolean;
  readonly isCellAvailable: (q: number, r: number, item: TItem) => boolean;
  readonly showOverhang?: boolean;
}

export interface HexDragAndDropSession<TItem> {
  readonly setBoardNode: (node: ComponentRef<typeof View> | null) => void;
  readonly boardWidth: number;
  readonly dragGhost: DragGhostController;
  readonly previewController: BoardPreviewController;
  readonly reduceMotion: boolean;
  readonly measureBoard: () => void;
  readonly resolveCoord: (item: TItem, pageX: number, liftedPageY: number) => AxialOffset | null;
  readonly previewAtCoord: (item: TItem, q: number, r: number) => void;
  readonly clearPreview: () => void;
  readonly startDrag: (
    item: TItem,
    pageX: number,
    pageY: number,
    options?: { readonly previewImmediately?: boolean },
  ) => void;
  readonly moveDrag: (item: TItem, pageX: number, pageY: number) => AxialOffset | null;
  readonly endDrag: (item: TItem, pageX: number, pageY: number) => AxialOffset | null;
}

/**
 * Generic, variant-agnostic drag-and-drop & live preview controller shared by
 * all hex-grid games (Hexa Lines, Hexa Fit, Hexa Sort, Hexa Relic).
 *
 * Centralizes board measurement, lifted finger tracking, 1:1 ghost updates,
 * axial hit-testing, coordinate deduplication, and zero-rerender preview
 * projection so visual or interaction changes apply consistently everywhere.
 */
export function useHexDragAndDrop<TItem>(
  config: UseHexDragAndDropConfig<TItem>,
): HexDragAndDropSession<TItem> {
  const boardNodeRef = useRef<ComponentRef<typeof View> | null>(null);
  const boardBoundsRef = useRef<BoardBounds | null>(null);
  const lastPreviewKeyRef = useRef<string | null>(null);
  const [boardWidth, setBoardWidth] = useState<number>(config.layout.viewWidth);
  const reduceMotion = useReducedMotion();
  const dragGhost = useDragGhostController();
  const previewController = useBoardPreviewController();

  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const setBoardNode = useCallback((node: ComponentRef<typeof View> | null) => {
    boardNodeRef.current = node;
  }, []);

  const measureBoard = useCallback(() => {
    measureBoardNode(boardNodeRef.current as MeasurableBoardNode | null, (bounds) => {
      boardBoundsRef.current = bounds;
      if (bounds.width > 0) {
        setBoardWidth((prev) => (Math.abs(prev - bounds.width) > 0.5 ? bounds.width : prev));
      }
    });
  }, []);

  const resolveCoord = useCallback(
    (item: TItem, pageX: number, liftedPageY: number): AxialOffset | null => {
      const current = configRef.current;
      return resolveBoardAxialFromPage(
        pageX,
        liftedPageY,
        boardBoundsRef.current,
        current.layout,
        current.getPieceCells(item),
      );
    },
    [],
  );

  const previewAtCoord = useCallback(
    (item: TItem, q: number, r: number) => {
      const nextKey = `${q},${r}`;
      if (nextKey === lastPreviewKeyRef.current) {
        return;
      }
      lastPreviewKeyRef.current = nextKey;
      const current = configRef.current;
      const cells = projectBoardPreviewCells({
        anchorQ: q,
        anchorR: r,
        pieceCells: current.getPieceCells(item),
        layout: current.layout,
        isCellOnBoard: current.isCellOnBoard,
        isCellAvailable: (cq, cr) => current.isCellAvailable(cq, cr, item),
        showOverhang: current.showOverhang ?? true,
      });
      if (cells.length > 0) {
        previewController.setCells(cells);
      } else {
        previewController.clear();
      }
    },
    [previewController],
  );

  const clearPreview = useCallback(() => {
    lastPreviewKeyRef.current = null;
    previewController.clear();
  }, [previewController]);

  const startDrag = useCallback(
    (
      item: TItem,
      pageX: number,
      pageY: number,
      options?: { readonly previewImmediately?: boolean },
    ) => {
      measureBoard();
      lastPreviewKeyRef.current = null;
      previewController.clear();
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.start(pageX, liftedY, STANDARD_DRAG_GHOST_OPACITY, reduceMotion);
      if (options?.previewImmediately) {
        const coord = resolveCoord(item, pageX, liftedY);
        if (coord) {
          previewAtCoord(item, coord.q, coord.r);
        }
      }
    },
    [dragGhost, measureBoard, previewAtCoord, previewController, reduceMotion, resolveCoord],
  );

  const moveDrag = useCallback(
    (item: TItem, pageX: number, pageY: number): AxialOffset | null => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      dragGhost.move(pageX, liftedY, reduceMotion);
      const coord = resolveCoord(item, pageX, liftedY);
      if (coord) {
        previewAtCoord(item, coord.q, coord.r);
      } else if (lastPreviewKeyRef.current !== null) {
        clearPreview();
      }
      return coord;
    },
    [clearPreview, dragGhost, previewAtCoord, reduceMotion, resolveCoord],
  );

  const endDrag = useCallback(
    (item: TItem, pageX: number, pageY: number): AxialOffset | null => {
      const liftedY = pageY - STANDARD_DRAG_FINGER_OFFSET_Y;
      const coord = resolveCoord(item, pageX, liftedY);
      clearPreview();
      return coord;
    },
    [clearPreview, resolveCoord],
  );

  return useMemo(
    () => ({
      setBoardNode,
      boardWidth,
      dragGhost,
      previewController,
      reduceMotion,
      measureBoard,
      resolveCoord,
      previewAtCoord,
      clearPreview,
      startDrag,
      moveDrag,
      endDrag,
    }),
    [
      setBoardNode,
      boardWidth,
      dragGhost,
      previewController,
      reduceMotion,
      measureBoard,
      resolveCoord,
      previewAtCoord,
      clearPreview,
      startDrag,
      moveDrag,
      endDrag,
    ],
  );
}
