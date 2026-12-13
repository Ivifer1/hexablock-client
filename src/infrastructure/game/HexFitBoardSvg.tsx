import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg from 'react-native-svg';
import type { FitCellViewDTO } from '../../application/dtos';
import { AnimatedClearPop, AnimatedFade, MOTION_SPRINGS, useReducedMotion } from '../motion';
import { LIGHT_THEME, type Theme } from '../theme';
import {
  LiveBoardPreviewOverlay,
  type BoardPreviewController,
} from './BoardPreviewGlideOverlay';
import {
  HexEmptyCellSvg,
  HexFilledTileSvg,
  axialToPixel,
  pixelToAxial,
} from './HexTileSvg';
import { useBoardCellTransitions } from './useBoardCellTransitions';

export const FIT_BOARD_VIEW_SIZE = 360;
const FIT_BOARD_PADDING = 22;
const MAX_FIT_HEX_SIZE = 36;
const MIN_FIT_HEX_SIZE = 15;
const CELL_ENTER_DURATION_MS = 280;
const CELL_EXIT_DURATION_MS = 210;
const CELL_EXIT_LIFT_DISTANCE = 10;

const getFitCellKey = (cell: FitCellViewDTO): string => cell.key;
const isFitCellOccupied = (cell: FitCellViewDTO): boolean => cell.color !== null;
const getFitCellVisualSig = (cell: FitCellViewDTO): string =>
  `${cell.pieceId ?? ''}:${cell.color ?? ''}`;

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
    return { hexSize: 24, offsetX: viewSize / 2, offsetY: viewSize / 2 };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const cell of cells) {
    const { x, y } = axialToPixel(cell.q, cell.r, 1);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const unitWidth = maxX - minX + Math.sqrt(3);
  const unitHeight = maxY - minY + 2;
  const available = viewSize - FIT_BOARD_PADDING * 2;
  const rawHexSize = Math.min(
    available / Math.max(1, unitWidth),
    available / Math.max(1, unitHeight),
  );
  const hexSize = Math.max(MIN_FIT_HEX_SIZE, Math.min(MAX_FIT_HEX_SIZE, rawHexSize));

  const centerUnitX = (minX + maxX) / 2;
  const centerUnitY = (minY + maxY) / 2;

  return {
    hexSize,
    offsetX: viewSize / 2 - centerUnitX * hexSize,
    offsetY: viewSize / 2 - centerUnitY * hexSize,
  };
}

export function fitPixelToAxial(
  localX: number,
  localY: number,
  layout: FitBoardLayout,
): { readonly q: number; readonly r: number } {
  return pixelToAxial(localX - layout.offsetX, localY - layout.offsetY, layout.hexSize);
}

interface FitBaseBoardSvgProps {
  readonly cells: readonly FitCellViewDTO[];
  readonly baseSignature: string;
  readonly enteringKeys: ReadonlySet<string>;
  readonly hexSize: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly drawRadius: number;
  readonly theme: Theme;
  readonly isDark: boolean;
}

const FitBaseBoardSvg = memo(
  function FitBaseBoardSvg({
    cells,
    enteringKeys,
    hexSize,
    offsetX,
    offsetY,
    drawRadius,
    theme,
    isDark,
  }: FitBaseBoardSvgProps) {
    return (
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${FIT_BOARD_VIEW_SIZE} ${FIT_BOARD_VIEW_SIZE}`}
        style={styles.svg}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, hexSize);
          const cx = offsetX + x;
          const cy = offsetY + y;

          if (!cell.color || enteringKeys.has(cell.key)) {
            return (
              <HexEmptyCellSvg
                key={cell.key}
                cx={cx}
                cy={cy}
                radius={drawRadius}
                theme={theme}
                isDark={isDark}
              />
            );
          }

          return (
            <HexFilledTileSvg
              key={cell.key}
              cx={cx}
              cy={cy}
              radius={drawRadius}
              colorKey={cell.color}
              theme={theme}
              isDark={isDark}
            />
          );
        })}
      </Svg>
    );
  },
  (prev, next) =>
    prev.baseSignature === next.baseSignature &&
    prev.hexSize === next.hexSize &&
    prev.offsetX === next.offsetX &&
    prev.offsetY === next.offsetY &&
    prev.drawRadius === next.drawRadius &&
    prev.theme === next.theme &&
    prev.isDark === next.isDark,
);

interface FitBoardHitTargetsProps {
  readonly cells: readonly FitCellViewDTO[];
  readonly hitSignature: string;
  readonly hexSize: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scale: number;
  readonly onCellPress: (cell: FitCellViewDTO) => void;
  readonly onCellPressIn?: (cell: FitCellViewDTO, event: GestureResponderEvent) => void;
  readonly onCellPressOut?: (cell: FitCellViewDTO) => void;
}

const FitBoardHitTargets = memo(
  function FitBoardHitTargets({
    cells,
    hexSize,
    offsetX,
    offsetY,
    scale,
    onCellPress,
    onCellPressIn,
    onCellPressOut,
  }: FitBoardHitTargetsProps) {
    const hitSize = hexSize * 1.5 * scale;
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, hexSize);
          const cx = (offsetX + x) * scale;
          const cy = (offsetY + y) * scale;
          return (
            <Pressable
              key={`hit-${cell.key}`}
              testID={`fit-cell-${cell.q}-${cell.r}`}
              onPressIn={onCellPressIn ? (event) => onCellPressIn(cell, event) : undefined}
              onPressOut={onCellPressOut ? () => onCellPressOut(cell) : undefined}
              onPress={() => onCellPress(cell)}
              accessibilityRole="button"
              accessibilityLabel={`Hex cell ${cell.q}, ${cell.r}`}
              style={[
                styles.hitTarget,
                cell.pieceId ? styles.placedHitTarget : null,
                {
                  width: hitSize,
                  height: hitSize,
                  left: cx - hitSize / 2,
                  top: cy - hitSize / 2,
                },
              ]}
            />
          );
        })}
      </View>
    );
  },
  (prev, next) =>
    prev.hitSignature === next.hitSignature &&
    prev.hexSize === next.hexSize &&
    prev.offsetX === next.offsetX &&
    prev.offsetY === next.offsetY &&
    prev.scale === next.scale &&
    prev.onCellPress === next.onCellPress &&
    prev.onCellPressIn === next.onCellPressIn &&
    prev.onCellPressOut === next.onCellPressOut,
);

interface HexFitBoardSvgProps {
  readonly cells: readonly FitCellViewDTO[];
  readonly moveCount?: number;
  readonly theme?: Theme;
  readonly isDark?: boolean;
  readonly previewController?: BoardPreviewController;
  readonly suppressedExitPieceId?: string | null;
  readonly onCellPress?: (cell: FitCellViewDTO) => void;
  readonly onCellPressIn?: (cell: FitCellViewDTO, event: GestureResponderEvent) => void;
  readonly onCellPressOut?: (cell: FitCellViewDTO) => void;
}

export function HexFitBoardSvg({
  cells,
  theme = LIGHT_THEME,
  isDark = false,
  previewController,
  suppressedExitPieceId = null,
  onCellPress,
  onCellPressIn,
  onCellPressOut,
}: HexFitBoardSvgProps) {
  const reduceMotion = useReducedMotion();
  const [boardSize, setBoardSize] = useState<number>(FIT_BOARD_VIEW_SIZE);
  const {
    enteringCells,
    enteringKeys,
    exitingCells,
    enterEpoch,
    exitEpoch,
  } = useBoardCellTransitions({
    cells,
    getKey: getFitCellKey,
    isOccupied: isFitCellOccupied,
    getVisualSignature: getFitCellVisualSig,
    enterDurationMs: CELL_ENTER_DURATION_MS,
    exitDurationMs: CELL_EXIT_DURATION_MS,
    reduceMotion,
  });

  const layout = useMemo(() => computeFitBoardLayout(cells), [cells]);
  const drawRadius = layout.hexSize * 0.91;
  const scale = boardSize / FIT_BOARD_VIEW_SIZE;
  const popSvgSize = Math.ceil(drawRadius * 2.4);
  const popBoxSize = popSvgSize * scale;
  const halfPopBox = popBoxSize / 2;

  const previewCells = useMemo(
    () => cells.filter((c) => c.preview !== 'NONE'),
    [cells],
  );
  const previewGlideCells = useMemo(
    () =>
      previewCells.map((cell) => {
        const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
        return {
          x: layout.offsetX + x,
          y: layout.offsetY + y,
          isValid: cell.preview === 'VALID',
        };
      }),
    [previewCells, layout.hexSize, layout.offsetX, layout.offsetY],
  );
  const baseSignature = useMemo(
    () =>
      cells
        .map((c) => `${c.key}:${c.color ?? ''}:${c.pieceId ?? ''}:${enteringKeys.has(c.key) ? 1 : 0}`)
        .join('|'),
    [cells, enteringKeys],
  );
  const hitSignature = useMemo(
    () => cells.map((c) => `${c.key}:${c.pieceId ?? ''}`).join('|'),
    [cells],
  );

  return (
    <View
      style={styles.container}
      testID="fit-board-svg"
      accessibilityLabel="game-board"
      onLayout={(evt) => {
        const nextWidth = evt.nativeEvent.layout.width;
        if (nextWidth > 0) {
          setBoardSize(nextWidth);
        }
      }}
    >
      <FitBaseBoardSvg
        cells={cells}
        baseSignature={baseSignature}
        enteringKeys={enteringKeys}
        hexSize={layout.hexSize}
        offsetX={layout.offsetX}
        offsetY={layout.offsetY}
        drawRadius={drawRadius}
        theme={theme}
        isDark={isDark}
      />

      {enteringCells.length > 0 ? (
        <View pointerEvents="none" style={styles.cellOverlayRoot}>
          {enteringCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
            const left = (layout.offsetX + x) * scale - halfPopBox;
            const top = (layout.offsetY + y) * scale - halfPopBox;
            return (
              <AnimatedFade
                key={`fit-enter-${enterEpoch}-${cell.key}`}
                triggerKey={`fit-enter-${enterEpoch}-${cell.key}`}
                animateOnMount
                fromOpacity={0.3}
                fromScale={0.72}
                spring={MOTION_SPRINGS.snappy}
                durationMs={CELL_ENTER_DURATION_MS}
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

      {exitingCells.length > 0 ? (
        <View pointerEvents="none" style={styles.cellOverlayRoot}>
          {exitingCells
            .filter((cell) => !suppressedExitPieceId || cell.pieceId !== suppressedExitPieceId)
            .map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
            const left = (layout.offsetX + x) * scale - halfPopBox;
            const top = (layout.offsetY + y) * scale - halfPopBox;
            return (
              <AnimatedClearPop
                key={`fit-exit-${exitEpoch}-${cell.key}`}
                triggerKey={`fit-exit-${exitEpoch}-${cell.key}`}
                originX={left}
                originY={top}
                liftDistance={CELL_EXIT_LIFT_DISTANCE * scale}
                durationMs={CELL_EXIT_DURATION_MS}
                reduceMotion={reduceMotion}
                accessibilityLabel="fit-tile-exit"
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

      <LiveBoardPreviewOverlay
        controller={previewController}
        fallbackCells={previewGlideCells}
        drawRadius={drawRadius}
        scale={scale}
        theme={theme}
        reduceMotion={reduceMotion}
      />

      {onCellPress ? (
        <FitBoardHitTargets
          cells={cells}
          hitSignature={hitSignature}
          hexSize={layout.hexSize}
          offsetX={layout.offsetX}
          offsetY={layout.offsetY}
          scale={scale}
          onCellPress={onCellPress}
          onCellPressIn={onCellPressIn}
          onCellPressOut={onCellPressOut}
        />
      ) : null}
    </View>
  );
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
