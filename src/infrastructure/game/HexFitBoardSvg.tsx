import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import type { FitCellViewDTO } from '../../application/dtos';
import { AnimatedClearPop, AnimatedFade, useReducedMotion } from '../motion';
import { LIGHT_THEME, type Theme } from '../theme';
import {
  HexEmptyCellSvg,
  HexFilledTileSvg,
  HexPreviewTileSvg,
  axialToPixel,
  pixelToAxial,
} from './HexTileSvg';

export const FIT_BOARD_VIEW_SIZE = 360;
const FIT_BOARD_PADDING = 22;
const MAX_FIT_HEX_SIZE = 36;
const MIN_FIT_HEX_SIZE = 15;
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
  const previewSignature = useMemo(
    () => previewCells.map((c) => `${c.key}:${c.preview}`).join('|'),
    [previewCells],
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
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${FIT_BOARD_VIEW_SIZE} ${FIT_BOARD_VIEW_SIZE}`}
        style={styles.svg}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
          const cx = layout.offsetX + x;
          const cy = layout.offsetY + y;

          if (!cell.color || poppingKeys.has(cell.key)) {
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
          {cells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
            const cx = (layout.offsetX + x) * scale;
            const cy = (layout.offsetY + y) * scale;
            const hitSize = layout.hexSize * 1.5 * scale;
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
                    left: cx - hitSize / 2,
                    top: cy - hitSize / 2,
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
