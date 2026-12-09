import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import type { FitCellViewDTO } from '../../application/dtos';
import type {
  BoardCellViewDTO,
  BoardViewDTO,
} from '../../application/dtos/board-view.dto';
import {
  POINTY_HEX_GEOMETRY_ID,
  STANDARD_HEX_INSET_RATIO,
  boardPointToScreenPoint,
  buildPointyHexVertices,
  computeBoardViewport,
  computePointyHexBounds,
  pointyHexAxialToCenter,
  pointyHexPointToAxial,
  screenPointToBoardPoint,
} from '../board/BoardViewportMath';
import { GameBoardView } from '../board/GameBoardView';
import { EMPTY_CELL_CONTENT_RENDERER } from '../board/renderers/EmptyCellContentRenderer';
import type { CellVisualSurface } from '../board/PolygonCellShapeRenderer';
import { AnimatedClearPop, AnimatedFade, useReducedMotion } from '../motion';
import { LIGHT_THEME, type Theme } from '../theme';
import {
  HexFilledTileSvg,
  HexPreviewTileSvg,
  axialToPixel,
  pixelToAxial,
  resolvePieceBorderColor,
  resolvePieceColor,
} from './HexTileSvg';

export const FIT_BOARD_VIEW_SIZE = 360;
const FIT_BOARD_PADDING_RATIO = 0.06;
const FIT_UNIT_HEX_SIZE = 24;
const CELL_POP_DURATION_MS = 135;
const RESTART_VANISH_DURATION_MS = 260;

export interface FitBoardLayout {
  readonly hexSize: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

export function computeFitBoardLayout(
  cells: readonly FitCellViewDTO[],
  viewSize = FIT_BOARD_VIEW_SIZE,
): FitBoardLayout {
  if (cells.length === 0) {
    return { hexSize: FIT_UNIT_HEX_SIZE, offsetX: viewSize / 2, offsetY: viewSize / 2 };
  }

  const bounds = computePointyHexBounds(cells, FIT_UNIT_HEX_SIZE);
  const viewport = computeBoardViewport(
    bounds,
    viewSize,
    viewSize,
    FIT_BOARD_PADDING_RATIO,
  );

  return {
    hexSize: FIT_UNIT_HEX_SIZE * viewport.scale,
    offsetX: viewport.offsetX,
    offsetY: viewport.offsetY,
  };
}

export function fitPixelToAxial(
  localX: number,
  localY: number,
  layout: FitBoardLayout,
): { readonly q: number; readonly r: number } {
  return pixelToAxial(localX - layout.offsetX, localY - layout.offsetY, layout.hexSize);
}

interface HexFitBoardSvgProps {
  readonly cells: readonly FitCellViewDTO[];
  readonly moveCount?: number;
  readonly theme?: Theme;
  readonly isDark?: boolean;
  readonly onCellPress?: (cell: FitCellViewDTO) => void;
  readonly onCellPressIn?: (cell: FitCellViewDTO) => void;
}

export function HexFitBoardSvg({
  cells,
  moveCount = 0,
  theme = LIGHT_THEME,
  isDark = false,
  onCellPress,
  onCellPressIn,
}: HexFitBoardSvgProps) {
  const reduceMotion = useReducedMotion();
  const [boardSize, setBoardSize] = useState<number>(FIT_BOARD_VIEW_SIZE);
  const [trackedMoveCount, setTrackedMoveCount] = useState<number>(moveCount);
  const [prevOccupiedKeys, setPrevOccupiedKeys] = useState<ReadonlySet<string>>(
    () => new Set(cells.filter((c) => c.color !== null).map((c) => c.key)),
  );
  const [prevOccupiedSnapshot, setPrevOccupiedSnapshot] = useState<readonly FitCellViewDTO[]>(
    () => cells.filter((c) => c.color !== null),
  );
  const [poppingCells, setPoppingCells] = useState<readonly FitCellViewDTO[]>([]);
  const [vanishingCells, setVanishingCells] = useState<readonly FitCellViewDTO[]>([]);
  const [vanishEpoch, setVanishEpoch] = useState<number>(0);

  if (moveCount !== trackedMoveCount) {
    const isRestart = moveCount === 0 && trackedMoveCount > 0;
    const nextOccupied = new Set(cells.filter((c) => c.color !== null).map((c) => c.key));
    const newlyPlaced =
      moveCount > trackedMoveCount
        ? cells.filter((c) => c.color !== null && !prevOccupiedKeys.has(c.key))
        : [];
    if (isRestart && prevOccupiedSnapshot.length > 0) {
      setVanishingCells(prevOccupiedSnapshot);
      setVanishEpoch((prev) => prev + 1);
    }
    setTrackedMoveCount(moveCount);
    setPrevOccupiedKeys(nextOccupied);
    setPrevOccupiedSnapshot(cells.filter((c) => c.color !== null));
    setPoppingCells(newlyPlaced);
  }

  const poppingKeys = useMemo(
    () => new Set(poppingCells.map((c) => c.key)),
    [poppingCells],
  );

  useEffect(() => {
    if (poppingCells.length === 0) return;
    const timer = setTimeout(() => setPoppingCells([]), CELL_POP_DURATION_MS + 15);
    return () => clearTimeout(timer);
  }, [poppingCells]);

  useEffect(() => {
    if (vanishingCells.length === 0) return;
    const timer = setTimeout(() => setVanishingCells([]), RESTART_VANISH_DURATION_MS + 20);
    return () => clearTimeout(timer);
  }, [vanishingCells]);

  const boardView: BoardViewDTO<CellVisualSurface> = useMemo(() => {
    const bounds = computePointyHexBounds(cells, FIT_UNIT_HEX_SIZE);
    const cellRadius = FIT_UNIT_HEX_SIZE * STANDARD_HEX_INSET_RATIO;

    const viewCells: BoardCellViewDTO<CellVisualSurface>[] = cells.map((cell) => {
      const center = pointyHexAxialToCenter(cell.q, cell.r, FIT_UNIT_HEX_SIZE);
      const vertices = buildPointyHexVertices(center.x, center.y, cellRadius);

      if (cell.color && !poppingKeys.has(cell.key)) {
        const fill = resolvePieceColor(cell.color, theme);
        return {
          coordKey: cell.key,
          center,
          radius: cellRadius,
          vertices,
          cellState: 'occupied',
          occupied: true,
          highlight: 'none',
          interactive: Boolean(onCellPress),
          visual: {
            fill,
            stroke: resolvePieceBorderColor(fill, isDark),
            strokeWidth: 1.8,
          },
        };
      }

      return {
        coordKey: cell.key,
        center,
        radius: cellRadius,
        vertices,
        cellState: 'empty',
        occupied: false,
        highlight: 'none',
        interactive: Boolean(onCellPress),
        visual: undefined,
      };
    });

    return {
      geometryId: POINTY_HEX_GEOMETRY_ID,
      bounds,
      cells: viewCells,
      cellCount: viewCells.length,
      occupiedCount: viewCells.filter((c) => c.occupied).length,
    };
  }, [cells, isDark, onCellPress, poppingKeys, theme]);

  const viewport = useMemo(
    () =>
      computeBoardViewport(
        boardView.bounds,
        boardSize,
        boardSize,
        FIT_BOARD_PADDING_RATIO,
      ),
    [boardSize, boardView.bounds],
  );

  const cellByKey = useMemo(() => {
    const map = new Map<string, FitCellViewDTO>();
    for (const cell of cells) {
      map.set(cell.key, cell);
    }
    return map;
  }, [cells]);

  const layout = useMemo(() => computeFitBoardLayout(cells), [cells]);
  const drawRadius = layout.hexSize * STANDARD_HEX_INSET_RATIO;
  const scale = boardSize / FIT_BOARD_VIEW_SIZE;
  const popSvgSize = Math.ceil(drawRadius * 2.4);
  const popBoxSize = popSvgSize * scale;
  const halfPopBox = popBoxSize / 2;
  const hitSize = FIT_UNIT_HEX_SIZE * viewport.scale * 1.5;

  const previewCells = useMemo(
    () => cells.filter((c) => c.preview !== 'NONE'),
    [cells],
  );
  const previewSignature = useMemo(
    () => previewCells.map((c) => `${c.key}:${c.preview}`).join('|'),
    [previewCells],
  );

  return (
    <View
      style={styles.container}
      testID="fit-board-svg"
      onLayout={(evt) => {
        const nextWidth = evt.nativeEvent.layout.width;
        if (nextWidth > 0) {
          setBoardSize(nextWidth);
        }
      }}
    >
      <GameBoardView
        testID="fit-board-view"
        board={boardView}
        width={boardSize}
        height={boardSize}
        paddingRatio={FIT_BOARD_PADDING_RATIO}
        theme={theme}
        contentRenderer={EMPTY_CELL_CONTENT_RENDERER}
        accessibilityLabel="game-board"
        onCellPress={
          onCellPress
            ? (coordKey) => {
                const matched = cellByKey.get(coordKey);
                if (matched) onCellPress(matched);
              }
            : undefined
        }
      />

      {poppingCells.length > 0 ? (
        <View pointerEvents="none" style={styles.cellOverlayRoot}>
          {poppingCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
            const left = (layout.offsetX + x) * scale - halfPopBox;
            const top = (layout.offsetY + y) * scale - halfPopBox;
            return (
              <AnimatedFade
                key={`fit-pop-${moveCount}-${cell.key}`}
                triggerKey={`fit-pop-${moveCount}-${cell.key}`}
                animateOnMount
                fromOpacity={0.35}
                fromScale={0.76}
                durationMs={CELL_POP_DURATION_MS}
                reduceMotion={reduceMotion}
                style={[styles.cellPopBox, { left, top, width: popBoxSize, height: popBoxSize }]}
              >
                <Svg width="100%" height="100%" viewBox={`0 0 ${popSvgSize} ${popSvgSize}`}>
                  <HexFilledTileSvg
                    cx={popSvgSize / 2}
                    cy={popSvgSize / 2}
                    radius={drawRadius}
                    colorKey={cell.color ?? 'cyan'}
                    theme={theme}
                    isDark={isDark}
                  />
                </Svg>
              </AnimatedFade>
            );
          })}
        </View>
      ) : null}

      {vanishingCells.length > 0 ? (
        <View pointerEvents="none" style={styles.cellOverlayRoot}>
          {vanishingCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
            const left = (layout.offsetX + x) * scale - halfPopBox;
            const top = (layout.offsetY + y) * scale - halfPopBox;
            return (
              <AnimatedClearPop
                key={`fit-vanish-${vanishEpoch}-${cell.key}`}
                triggerKey={`fit-vanish-${vanishEpoch}-${cell.key}`}
                originX={left}
                originY={top}
                liftDistance={0}
                durationMs={RESTART_VANISH_DURATION_MS}
                reduceMotion={reduceMotion}
                accessibilityLabel="fit-restart-vanish"
                style={[styles.cellPopBox, { width: popBoxSize, height: popBoxSize }]}
              >
                <Svg width="100%" height="100%" viewBox={`0 0 ${popSvgSize} ${popSvgSize}`}>
                  <HexFilledTileSvg
                    cx={popSvgSize / 2}
                    cy={popSvgSize / 2}
                    radius={drawRadius}
                    colorKey={cell.color ?? 'cyan'}
                    theme={theme}
                    isDark={isDark}
                  />
                </Svg>
              </AnimatedClearPop>
            );
          })}
        </View>
      ) : null}

      {previewCells.length > 0 ? (
        <View pointerEvents="none" style={styles.previewOverlay}>
          <AnimatedFade
            triggerKey={previewSignature}
            animateOnMount
            fromOpacity={0.35}
            fromScale={0.97}
            durationMs={110}
            reduceMotion={reduceMotion}
            style={styles.previewOverlay}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${FIT_BOARD_VIEW_SIZE} ${FIT_BOARD_VIEW_SIZE}`}
              style={styles.svg}
            >
              {previewCells.map((cell) => {
                const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
                return (
                  <HexPreviewTileSvg
                    key={`fit-preview-${cell.key}`}
                    cx={layout.offsetX + x}
                    cy={layout.offsetY + y}
                    radius={drawRadius}
                    isValid={cell.preview === 'VALID'}
                    theme={theme}
                  />
                );
              })}
            </Svg>
          </AnimatedFade>
        </View>
      ) : null}

      {onCellPress ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {boardView.cells.map((viewCell) => {
            const cell = cellByKey.get(viewCell.coordKey);
            if (!cell) return null;
            const screenPt = boardPointToScreenPoint(viewCell.center, viewport);
            return (
              <Pressable
                key={`hit-${cell.key}`}
                testID={`fit-cell-${cell.q}-${cell.r}`}
                onPressIn={onCellPressIn ? () => onCellPressIn(cell) : undefined}
                onPress={() => onCellPress(cell)}
                accessibilityRole="button"
                accessibilityLabel={`Hex cell ${cell.q}, ${cell.r}`}
                style={[
                  styles.hitTarget,
                  cell.pieceId ? styles.placedHitTarget : null,
                  {
                    width: hitSize,
                    height: hitSize,
                    left: screenPt.x - hitSize / 2,
                    top: screenPt.y - hitSize / 2,
                  },
                ]}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export function fitScreenPointToAxial(
  localX: number,
  localY: number,
  width: number,
  height: number,
  cells: readonly FitCellViewDTO[],
): { readonly q: number; readonly r: number } | null {
  if (cells.length === 0 || width <= 0 || height <= 0) {
    return null;
  }
  const bounds = computePointyHexBounds(cells, FIT_UNIT_HEX_SIZE);
  const viewport = computeBoardViewport(bounds, width, height, FIT_BOARD_PADDING_RATIO);
  const boardPoint = screenPointToBoardPoint({ x: localX, y: localY }, viewport);
  return pointyHexPointToAxial(boardPoint, FIT_UNIT_HEX_SIZE, cells);
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    userSelect: 'none',
    touchAction: 'none',
  } as Record<string, unknown>,
  svg: {
    maxWidth: 380,
    maxHeight: 380,
  },
  previewOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellOverlayRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  cellPopBox: {
    position: 'absolute',
  },
  hitTarget: {
    position: 'absolute',
    borderRadius: 999,
  },
  placedHitTarget: {
    cursor: 'grab',
  } as Record<string, unknown>,
});
