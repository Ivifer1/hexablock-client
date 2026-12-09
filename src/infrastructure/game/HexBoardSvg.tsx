import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import type { GamePlayCellDTO } from '../../application/dtos';
import { AnimatedClearPop, AnimatedFade, useReducedMotion } from '../motion';
import { LIGHT_THEME, type Theme } from '../theme';
import {
  LiveBoardPreviewOverlay,
  type BoardPreviewController,
} from './BoardPreviewGlideOverlay';
import {
  CELL_COLOR_PALETTE,
  HexEmptyCellSvg,
  HexFilledTileSvg,
  axialToPixel,
  hexPolygonPoints,
  pickRandomLinesTealShade,
  pixelToAxial,
  resolveLinesPieceColor,
  resolvePieceBorderColor,
  resolvePieceColor,
} from './HexTileSvg';

export {
  CELL_COLOR_PALETTE,
  axialToPixel,
  hexPolygonPoints,
  pickRandomLinesTealShade,
  pixelToAxial,
  resolveLinesPieceColor,
  resolvePieceBorderColor,
  resolvePieceColor,
};

export const HEX_BOARD_VIEW_SIZE = 360;
export const HEX_BOARD_HEX_SIZE = 22;

const CELL_POP_SVG_SIZE = 48;
const CELL_POP_DURATION_MS = 135;
const LINE_CLEAR_DURATION_MS = 380;
const RESTART_VANISH_DURATION_MS = 260;

interface VanishingLinesCell {
  readonly cell: GamePlayCellDTO;
  readonly fill: string;
}

interface ClearedLineSegment {
  readonly id: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

function extractClearedLineSegments(
  clearedCells: readonly GamePlayCellDTO[],
  center: number,
  hexSize: number,
  drawRadius: number,
): readonly ClearedLineSegment[] {
  if (clearedCells.length < 3) {
    return [];
  }

  const axisGroups = new Map<string, GamePlayCellDTO[]>();
  const addToGroup = (key: string, cell: GamePlayCellDTO) => {
    const existing = axisGroups.get(key);
    if (existing) {
      existing.push(cell);
    } else {
      axisGroups.set(key, [cell]);
    }
  };

  for (const cell of clearedCells) {
    addToGroup(`r:${cell.r}`, cell);
    addToGroup(`q:${cell.q}`, cell);
    addToGroup(`s:${-cell.q - cell.r}`, cell);
  }

  const segments: ClearedLineSegment[] = [];
  const extension = drawRadius * 0.75;

  for (const [axisKey, group] of axisGroups.entries()) {
    if (group.length < 5) {
      continue;
    }

    const points = group
      .map((cell) => {
        const { x, y } = axialToPixel(cell.q, cell.r, hexSize);
        return { x: center + x, y: center + y };
      })
      .sort((a, b) => (Math.abs(a.x - b.x) > 0.5 ? a.x - b.x : a.y - b.y));

    const first = points[0];
    const last = points[points.length - 1];
    const dx = last.x - first.x;
    const dy = last.y - first.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) {
      continue;
    }

    const ux = dx / length;
    const uy = dy / length;
    segments.push({
      id: axisKey,
      x1: first.x - ux * extension,
      y1: first.y - uy * extension,
      x2: last.x + ux * extension,
      y2: last.y + uy * extension,
    });
  }

  return segments;
}

interface LinesBaseBoardSvgProps {
  readonly cells: readonly GamePlayCellDTO[];
  readonly baseSignature: string;
  readonly cellColors?: Readonly<Record<string, string>>;
  readonly poppingKeys: ReadonlySet<string>;
  readonly center: number;
  readonly drawRadius: number;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly onCellPress?: (q: number, r: number) => void;
}

const LinesBaseBoardSvg = memo(
  function LinesBaseBoardSvg({
    cells,
    cellColors,
    poppingKeys,
    center,
    drawRadius,
    isDark,
    theme,
    onCellPress,
  }: LinesBaseBoardSvgProps) {
    return (
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${HEX_BOARD_VIEW_SIZE} ${HEX_BOARD_VIEW_SIZE}`}
        style={styles.svg}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
          const cx = center + x;
          const cy = center + y;

          if (!cell.color || poppingKeys.has(cell.key)) {
            return (
              <HexEmptyCellSvg
                key={cell.key}
                cx={cx}
                cy={cy}
                radius={drawRadius}
                theme={theme}
                isDark={isDark}
                onPress={onCellPress ? () => onCellPress(cell.q, cell.r) : undefined}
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
              fillOverride={cellColors?.[cell.key] ?? resolveLinesPieceColor(cell.color, theme)}
              theme={theme}
              isDark={isDark}
              onPress={onCellPress ? () => onCellPress(cell.q, cell.r) : undefined}
            />
          );
        })}
      </Svg>
    );
  },
  (prev, next) =>
    prev.baseSignature === next.baseSignature &&
    prev.theme === next.theme &&
    prev.isDark === next.isDark &&
    prev.onCellPress === next.onCellPress,
);

interface HexBoardSvgProps {
  readonly cells: readonly GamePlayCellDTO[];
  readonly cellColors?: Readonly<Record<string, string>>;
  readonly moveCount: number;
  readonly isDark: boolean;
  readonly theme?: Theme;
  readonly previewController?: BoardPreviewController;
  readonly onCellPress?: (q: number, r: number) => void;
}

export function HexBoardSvg({
  cells,
  cellColors,
  moveCount,
  isDark,
  theme = LIGHT_THEME,
  previewController,
  onCellPress,
}: HexBoardSvgProps) {
  const reduceMotion = useReducedMotion();
  const [boardSize, setBoardSize] = useState<number>(HEX_BOARD_VIEW_SIZE);
  const [dismissedFlashMove, setDismissedFlashMove] = useState<number>(-1);
  const [trackedMoveCount, setTrackedMoveCount] = useState<number>(moveCount);
  const [prevOccupiedKeys, setPrevOccupiedKeys] = useState<ReadonlySet<string>>(
    () => new Set(cells.filter((c) => c.color !== null).map((c) => c.key)),
  );
  const [prevOccupiedSnapshot, setPrevOccupiedSnapshot] = useState<
    readonly VanishingLinesCell[]
  >(() =>
    cells
      .filter((c) => c.color !== null)
      .map((cell) => ({
        cell,
        fill: cellColors?.[cell.key] ?? resolveLinesPieceColor(cell.color ?? 'cyan', theme),
      })),
  );
  const [poppingCells, setPoppingCells] = useState<readonly GamePlayCellDTO[]>([]);
  const [vanishingCells, setVanishingCells] = useState<readonly VanishingLinesCell[]>([]);
  const [vanishEpoch, setVanishEpoch] = useState<number>(0);

  if (moveCount !== trackedMoveCount) {
    const isRestart = moveCount === 0 && trackedMoveCount > 0;
    const nextOccupied = new Set(cells.filter((c) => c.color !== null).map((c) => c.key));
    const newlyPlaced =
      moveCount > trackedMoveCount
        ? cells.filter((c) => c.color !== null && !prevOccupiedKeys.has(c.key))
        : [];
    const nextSnapshot: VanishingLinesCell[] = cells
      .filter((c) => c.color !== null)
      .map((cell) => ({
        cell,
        fill: cellColors?.[cell.key] ?? resolveLinesPieceColor(cell.color ?? 'cyan', theme),
      }));
    if (isRestart && prevOccupiedSnapshot.length > 0) {
      setVanishingCells(prevOccupiedSnapshot);
      setVanishEpoch((prev) => prev + 1);
    }
    setTrackedMoveCount(moveCount);
    setPrevOccupiedKeys(nextOccupied);
    setPrevOccupiedSnapshot(nextSnapshot);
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

  const clearedCells = useMemo(
    () => cells.filter((c) => c.justCleared),
    [cells],
  );
  const hasCleared = clearedCells.length > 0;
  const flashActive = hasCleared && dismissedFlashMove !== moveCount;

  const previewCells = useMemo(
    () => cells.filter((c) => c.previewState !== 'NONE'),
    [cells],
  );
  const baseSignature = useMemo(
    () =>
      cells
        .map(
          (c) =>
            `${c.key}:${c.color ?? ''}:${cellColors?.[c.key] ?? ''}:${poppingKeys.has(c.key) ? 1 : 0}`,
        )
        .join('|'),
    [cells, cellColors, poppingKeys],
  );

  useEffect(() => {
    if (!hasCleared) return;
    const timer = setTimeout(
      () => setDismissedFlashMove(moveCount),
      LINE_CLEAR_DURATION_MS + 20,
    );
    return () => clearTimeout(timer);
  }, [moveCount, hasCleared]);

  const drawRadius = 20;
  const center = HEX_BOARD_VIEW_SIZE / 2;
  const clearedLineSegments = useMemo(
    () => extractClearedLineSegments(clearedCells, center, HEX_BOARD_HEX_SIZE, drawRadius),
    [clearedCells, center, drawRadius],
  );
  const scale = boardSize / HEX_BOARD_VIEW_SIZE;
  const popBoxSize = CELL_POP_SVG_SIZE * scale;
  const halfPopBox = popBoxSize / 2;
  const previewGlideCells = useMemo(
    () =>
      previewCells.map((cell) => {
        const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
        return {
          x: center + x,
          y: center + y,
          isValid: cell.previewState === 'VALID',
        };
      }),
    [previewCells, center],
  );

  return (
    <View
      style={styles.container}
      accessibilityLabel="game-board"
      onLayout={(evt) => {
        const nextWidth = evt.nativeEvent.layout.width;
        if (nextWidth > 0) {
          setBoardSize(nextWidth);
        }
      }}
    >
      <LinesBaseBoardSvg
        cells={cells}
        baseSignature={baseSignature}
        cellColors={cellColors}
        poppingKeys={poppingKeys}
        center={center}
        drawRadius={drawRadius}
        isDark={isDark}
        theme={theme}
        onCellPress={onCellPress}
      />

      {poppingCells.length > 0 ? (
        <View pointerEvents="none" style={styles.cellOverlayRoot}>
          {poppingCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
            const left = (center + x) * scale - halfPopBox;
            const top = (center + y) * scale - halfPopBox;
            return (
              <AnimatedFade
                key={`pop-${moveCount}-${cell.key}`}
                triggerKey={`pop-${moveCount}-${cell.key}`}
                animateOnMount
                fromOpacity={0.35}
                fromScale={0.76}
                durationMs={CELL_POP_DURATION_MS}
                reduceMotion={reduceMotion}
                style={[
                  styles.cellPopBox,
                  { left, top, width: popBoxSize, height: popBoxSize },
                ]}
              >
                <Svg
                  width="100%"
                  height="100%"
                  viewBox={`0 0 ${CELL_POP_SVG_SIZE} ${CELL_POP_SVG_SIZE}`}
                >
                  <HexFilledTileSvg
                    cx={CELL_POP_SVG_SIZE / 2}
                    cy={CELL_POP_SVG_SIZE / 2}
                    radius={drawRadius}
                    colorKey={cell.color ?? 'cyan'}
                    fillOverride={
                      cellColors?.[cell.key] ??
                      resolveLinesPieceColor(cell.color ?? 'cyan', theme)
                    }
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
          {vanishingCells.map(({ cell, fill }) => {
            const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
            const left = (center + x) * scale - halfPopBox;
            const top = (center + y) * scale - halfPopBox;
            return (
              <AnimatedClearPop
                key={`vanish-${vanishEpoch}-${cell.key}`}
                triggerKey={`vanish-${vanishEpoch}-${cell.key}`}
                originX={left}
                originY={top}
                liftDistance={0}
                durationMs={RESTART_VANISH_DURATION_MS}
                reduceMotion={reduceMotion}
                accessibilityLabel="lines-restart-vanish"
                style={[styles.cellPopBox, { width: popBoxSize, height: popBoxSize }]}
              >
                <Svg
                  width="100%"
                  height="100%"
                  viewBox={`0 0 ${CELL_POP_SVG_SIZE} ${CELL_POP_SVG_SIZE}`}
                >
                  <HexFilledTileSvg
                    cx={CELL_POP_SVG_SIZE / 2}
                    cy={CELL_POP_SVG_SIZE / 2}
                    radius={drawRadius}
                    colorKey={cell.color ?? 'cyan'}
                    fillOverride={fill}
                    theme={theme}
                    isDark={isDark}
                  />
                </Svg>
              </AnimatedClearPop>
            );
          })}
        </View>
      ) : null}

      {flashActive ? (
        <View pointerEvents="none" style={styles.cellOverlayRoot}>
          {clearedCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, HEX_BOARD_HEX_SIZE);
            const left = (center + x) * scale - halfPopBox;
            const top = (center + y) * scale - halfPopBox;
            return (
              <AnimatedClearPop
                key={`clear-${moveCount}-${cell.key}`}
                triggerKey={`clear-${moveCount}-${cell.key}`}
                originX={left}
                originY={top}
                liftDistance={0}
                durationMs={LINE_CLEAR_DURATION_MS}
                reduceMotion={reduceMotion}
                style={[styles.cellPopBox, { width: popBoxSize, height: popBoxSize }]}
              >
                <Svg
                  width="100%"
                  height="100%"
                  viewBox={`0 0 ${CELL_POP_SVG_SIZE} ${CELL_POP_SVG_SIZE}`}
                >
                  <HexFilledTileSvg
                    cx={CELL_POP_SVG_SIZE / 2}
                    cy={CELL_POP_SVG_SIZE / 2}
                    radius={drawRadius}
                    colorKey={cell.color ?? 'amber'}
                    theme={theme}
                    isDark={isDark}
                    isFlashing
                  />
                </Svg>
              </AnimatedClearPop>
            );
          })}
          {clearedLineSegments.length > 0 ? (
            <AnimatedClearPop
              key={`clear-beam-${moveCount}`}
              triggerKey={`clear-beam-${moveCount}`}
              originX={0}
              originY={0}
              liftDistance={0}
              durationMs={LINE_CLEAR_DURATION_MS}
              keepScale
              reduceMotion={reduceMotion}
              style={styles.previewOverlay}
            >
              <Svg
                width="100%"
                height="100%"
                viewBox={`0 0 ${HEX_BOARD_VIEW_SIZE} ${HEX_BOARD_VIEW_SIZE}`}
                style={styles.svg}
              >
                {clearedLineSegments.map((segment) => (
                  <Line
                    key={`beam-glow-${segment.id}`}
                    x1={segment.x1}
                    y1={segment.y1}
                    x2={segment.x2}
                    y2={segment.y2}
                    stroke="#FEF3C7"
                    strokeWidth={14}
                    strokeLinecap="round"
                    opacity={0.28}
                  />
                ))}
                {clearedLineSegments.map((segment) => (
                  <Line
                    key={`beam-core-${segment.id}`}
                    x1={segment.x1}
                    y1={segment.y1}
                    x2={segment.x2}
                    y2={segment.y2}
                    stroke="#FEF3C7"
                    strokeWidth={3.6}
                    strokeLinecap="round"
                    opacity={0.85}
                  />
                ))}
              </Svg>
            </AnimatedClearPop>
          ) : null}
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
  svg: {
    maxWidth: 380,
    maxHeight: 380,
  },
});
