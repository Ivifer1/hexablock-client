import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import type {
  SortCellViewDTO,
  SortClearAnimationDTO,
  SortPlacementAnimationDTO,
  SortTransferAnimationDTO,
} from '../../application/dtos';
import type {
  BoardCellViewDTO,
  BoardViewDTO,
} from '../../application/dtos/board-view.dto';
import {
  POINTY_HEX_GEOMETRY_ID,
  STANDARD_HEX_INSET_RATIO,
  buildPointyHexVertices,
  pointyHexAxialToCenter,
} from '../board/BoardViewportMath';
import { GameBoardView } from '../board/GameBoardView';
import {
  StackedTileContentRenderer,
  type StackedTileVisual,
} from '../board/renderers/StackedTileContentRenderer';
import {
  AnimatedArcFlight,
  AnimatedClearPop,
  AnimatedDropIn,
  AnimatedFade,
  useReducedMotion,
} from '../motion';
import { LIGHT_THEME, type Theme } from '../theme';
import {
  HexPreviewTileSvg,
  HexTileStackSvg,
  LINES_CLEAR_GOLD_FILL,
  LINES_CLEAR_GOLD_STROKE,
  axialToPixel,
  pixelToAxial,
  resolvePieceColor,
} from './HexTileSvg';

export const SORT_BOARD_VIEW_SIZE = 360;
export const SORT_BOARD_HEX_SIZE = 34;

const DRAW_RADIUS = 31;
const STACK_LAYER_STEP_Y = 4.6;
const MAX_VISIBLE_LAYERS = 12;
const BOARD_CENTER_Y_OFFSET = 16;
const TRANSFER_FLIGHT_MS = 150;
const TRANSFER_ARC_HEIGHT = 28;
const PLACEMENT_DROP_MS = 135;
const PLACEMENT_DROP_HEIGHT = 20;
const CLEAR_POP_MS = 260;
const CLEAR_LIFT_DISTANCE = 26;
const RESTART_VANISH_MS = 260;
const FLIGHT_SVG_SIZE = 92;
const CLEAR_SVG_SIZE = 120;
const SORT_BOARD_BOUNDS = {
  minX: -SORT_BOARD_VIEW_SIZE / 2,
  minY: -SORT_BOARD_VIEW_SIZE / 2 - BOARD_CENTER_Y_OFFSET,
  width: SORT_BOARD_VIEW_SIZE,
  height: SORT_BOARD_VIEW_SIZE,
} as const;
const SORT_STACK_CONTENT_RENDERER = new StackedTileContentRenderer({
  maxVisibleLayers: MAX_VISIBLE_LAYERS,
  layerOffsetRatio: STACK_LAYER_STEP_Y / (SORT_BOARD_HEX_SIZE * 0.94),
});

export function sortAxialToPixel(q: number, r: number): { x: number; y: number } {
  return axialToPixel(q, r, SORT_BOARD_HEX_SIZE);
}

export function sortPixelToAxial(x: number, y: number): { q: number; r: number } {
  return pixelToAxial(x, y, SORT_BOARD_HEX_SIZE);
}

interface HexStackBoardSvgProps {
  readonly cells: readonly SortCellViewDTO[];
  readonly activePlacement?: SortPlacementAnimationDTO | null;
  readonly activeTransfer?: SortTransferAnimationDTO | null;
  readonly activeClear?: SortClearAnimationDTO | null;
  readonly moveCount: number;
  readonly isDark: boolean;
  readonly theme?: Theme;
  readonly onCellPress: (q: number, r: number) => void;
}

function countTopRun(tiles: readonly string[]): number {
  if (tiles.length === 0) return 0;
  const top = tiles[tiles.length - 1];
  let count = 0;
  for (let i = tiles.length - 1; i >= 0; i -= 1) {
    if (tiles[i] !== top) break;
    count += 1;
  }
  return count;
}

function TransferFlightOverlay({
  transfer,
  containerSize,
  isDark,
  theme,
  reduceMotion,
}: {
  readonly transfer: SortTransferAnimationDTO;
  readonly containerSize: number;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly reduceMotion: boolean;
}) {
  const scale = containerSize / SORT_BOARD_VIEW_SIZE;
  const centerX = SORT_BOARD_VIEW_SIZE / 2;
  const centerY = SORT_BOARD_VIEW_SIZE / 2 + BOARD_CENTER_Y_OFFSET;

  const fromPx = sortAxialToPixel(transfer.fromQ, transfer.fromR);
  const toPx = sortAxialToPixel(transfer.toQ, transfer.toR);

  const fromLayers = Math.min(MAX_VISIBLE_LAYERS, Math.max(1, transfer.fromStartHeight));
  const toLayers = Math.min(MAX_VISIBLE_LAYERS, Math.max(0, transfer.toStartHeight));

  const flightWidth = FLIGHT_SVG_SIZE * scale;
  const halfFlight = flightWidth / 2;

  const startX = (centerX + fromPx.x) * scale - halfFlight;
  const startY = (centerY + fromPx.y - (fromLayers - 1) * STACK_LAYER_STEP_Y) * scale - halfFlight;
  const endX = (centerX + toPx.x) * scale - halfFlight;
  const endY = (centerY + toPx.y - toLayers * STACK_LAYER_STEP_Y) * scale - halfFlight;

  const visibleCount = Math.min(6, Math.max(1, transfer.count));
  const flightTiles = Array.from({ length: visibleCount }, () => transfer.color);
  const svgCenter = FLIGHT_SVG_SIZE / 2;
  const baseCy = svgCenter + ((visibleCount - 1) * STACK_LAYER_STEP_Y) / 2;

  return (
    <AnimatedArcFlight
      triggerKey={transfer.id}
      startX={startX}
      startY={startY}
      endX={endX}
      endY={endY}
      arcHeight={TRANSFER_ARC_HEIGHT * scale}
      durationMs={TRANSFER_FLIGHT_MS}
      reduceMotion={reduceMotion}
      accessibilityLabel="sort-transfer-flight"
      style={[styles.flightContainer, { width: flightWidth, height: flightWidth }]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${FLIGHT_SVG_SIZE} ${FLIGHT_SVG_SIZE}`}
      >
        <HexTileStackSvg
          cx={svgCenter}
          baseCy={baseCy}
          radius={DRAW_RADIUS}
          tiles={flightTiles}
          layerStepY={STACK_LAYER_STEP_Y}
          badgeText={String(transfer.count)}
          theme={theme}
          isDark={isDark}
        />
      </Svg>
    </AnimatedArcFlight>
  );
}

function ClearPopOverlay({
  clearAnim,
  containerSize,
  isDark,
  theme,
  reduceMotion,
}: {
  readonly clearAnim: SortClearAnimationDTO;
  readonly containerSize: number;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly reduceMotion: boolean;
}) {
  const scale = containerSize / SORT_BOARD_VIEW_SIZE;
  const centerX = SORT_BOARD_VIEW_SIZE / 2;
  const centerY = SORT_BOARD_VIEW_SIZE / 2 + BOARD_CENTER_Y_OFFSET;
  const cellPx = sortAxialToPixel(clearAnim.q, clearAnim.r);

  const visibleCount = Math.min(MAX_VISIBLE_LAYERS, Math.max(1, clearAnim.count));
  const tiles = Array.from({ length: visibleCount }, () => clearAnim.color);
  const stackSpan = (visibleCount - 1) * STACK_LAYER_STEP_Y;

  const boxSize = CLEAR_SVG_SIZE * scale;
  const halfBox = boxSize / 2;
  const baseOffsetY = clearAnim.baseHeight * STACK_LAYER_STEP_Y;
  const originX = (centerX + cellPx.x) * scale - halfBox;
  const originY = (centerY + cellPx.y - baseOffsetY - stackSpan / 2) * scale - halfBox;

  const svgCenter = CLEAR_SVG_SIZE / 2;
  const baseCy = svgCenter + stackSpan / 2;

  return (
    <AnimatedClearPop
      triggerKey={clearAnim.id}
      originX={originX}
      originY={originY}
      liftDistance={CLEAR_LIFT_DISTANCE * scale}
      durationMs={CLEAR_POP_MS}
      reduceMotion={reduceMotion}
      accessibilityLabel="sort-clear-pop"
      style={[styles.flightContainer, { width: boxSize, height: boxSize }]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${CLEAR_SVG_SIZE} ${CLEAR_SVG_SIZE}`}
      >
        <HexTileStackSvg
          cx={svgCenter}
          baseCy={baseCy}
          radius={DRAW_RADIUS}
          tiles={tiles}
          layerStepY={STACK_LAYER_STEP_Y}
          maxVisibleLayers={MAX_VISIBLE_LAYERS}
          badgeText="+1"
          theme={theme}
          isDark={isDark}
        />
      </Svg>
    </AnimatedClearPop>
  );
}

function PlacementDropOverlay({
  placement,
  containerSize,
  isDark,
  theme,
  reduceMotion,
}: {
  readonly placement: SortPlacementAnimationDTO;
  readonly containerSize: number;
  readonly isDark: boolean;
  readonly theme: Theme;
  readonly reduceMotion: boolean;
}) {
  const scale = containerSize / SORT_BOARD_VIEW_SIZE;
  const centerX = SORT_BOARD_VIEW_SIZE / 2;
  const centerY = SORT_BOARD_VIEW_SIZE / 2 + BOARD_CENTER_Y_OFFSET;
  const cellPx = sortAxialToPixel(placement.q, placement.r);

  const visibleCount = Math.min(MAX_VISIBLE_LAYERS, Math.max(1, placement.tiles.length));
  const stackSpan = (visibleCount - 1) * STACK_LAYER_STEP_Y;
  const boxSize = CLEAR_SVG_SIZE * scale;
  const halfBox = boxSize / 2;

  const originX = (centerX + cellPx.x) * scale - halfBox;
  const originY = (centerY + cellPx.y - stackSpan / 2) * scale - halfBox;
  const svgCenter = CLEAR_SVG_SIZE / 2;
  const baseCy = svgCenter + stackSpan / 2;

  return (
    <AnimatedDropIn
      triggerKey={placement.id}
      originX={originX}
      originY={originY}
      dropHeight={PLACEMENT_DROP_HEIGHT * scale}
      durationMs={PLACEMENT_DROP_MS}
      reduceMotion={reduceMotion}
      accessibilityLabel="sort-placement-drop"
      style={[styles.placementContainer, { width: boxSize, height: boxSize }]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${CLEAR_SVG_SIZE} ${CLEAR_SVG_SIZE}`}
      >
        <HexTileStackSvg
          cx={svgCenter}
          baseCy={baseCy}
          radius={DRAW_RADIUS}
          tiles={placement.tiles}
          layerStepY={STACK_LAYER_STEP_Y}
          maxVisibleLayers={MAX_VISIBLE_LAYERS}
          badgeText={String(countTopRun(placement.tiles))}
          theme={theme}
          isDark={isDark}
        />
      </Svg>
    </AnimatedDropIn>
  );
}

export function HexStackBoardSvg({
  cells,
  activePlacement = null,
  activeTransfer = null,
  activeClear = null,
  moveCount,
  isDark,
  theme = LIGHT_THEME,
  onCellPress,
}: HexStackBoardSvgProps) {
  const reduceMotion = useReducedMotion();
  const [containerSize, setContainerSize] = useState<number>(SORT_BOARD_VIEW_SIZE);
  const [dismissedFlashMove, setDismissedFlashMove] = useState<number>(-1);
  const [trackedMoveCount, setTrackedMoveCount] = useState<number>(moveCount);
  const [prevOccupiedStacks, setPrevOccupiedStacks] = useState<readonly SortCellViewDTO[]>(() =>
    cells.filter((c) => c.tiles.length > 0),
  );
  const [vanishingStacks, setVanishingStacks] = useState<readonly SortCellViewDTO[]>([]);
  const [vanishEpoch, setVanishEpoch] = useState<number>(0);
  const hasCleared = cells.some((c) => c.justCleared);
  const flashActive = hasCleared && dismissedFlashMove !== moveCount;

  if (moveCount !== trackedMoveCount) {
    if (moveCount === 0 && trackedMoveCount > 0 && prevOccupiedStacks.length > 0) {
      setVanishingStacks(prevOccupiedStacks);
      setVanishEpoch((prev) => prev + 1);
    }
    setTrackedMoveCount(moveCount);
    setPrevOccupiedStacks(cells.filter((c) => c.tiles.length > 0));
  }

  useEffect(() => {
    if (!hasCleared) return;
    const timer = setTimeout(() => setDismissedFlashMove(moveCount), 380);
    return () => clearTimeout(timer);
  }, [moveCount, hasCleared]);

  useEffect(() => {
    if (vanishingStacks.length === 0) return;
    const timer = setTimeout(() => setVanishingStacks([]), RESTART_VANISH_MS + 20);
    return () => clearTimeout(timer);
  }, [vanishingStacks]);

  const centerX = SORT_BOARD_VIEW_SIZE / 2;
  const centerY = SORT_BOARD_VIEW_SIZE / 2 + BOARD_CENTER_Y_OFFSET;

  // Render back-to-front (smaller y first) so front stacks naturally overlap back stacks
  const sortedCells = useMemo(() => {
    return [...cells].sort((a, b) => {
      const pyA = sortAxialToPixel(a.q, a.r).y;
      const pyB = sortAxialToPixel(b.q, b.r).y;
      if (pyA !== pyB) return pyA - pyB;
      return a.q - b.q;
    });
  }, [cells]);

  const placementY = activePlacement
    ? sortAxialToPixel(activePlacement.q, activePlacement.r).y
    : null;

  const { backStacks, frontStacks } = useMemo(() => {
    const back: SortCellViewDTO[] = [];
    const front: SortCellViewDTO[] = [];
    for (const cell of sortedCells) {
      if (cell.tiles.length === 0) continue;
      if (placementY !== null && sortAxialToPixel(cell.q, cell.r).y > placementY) {
        front.push(cell);
      } else {
        back.push(cell);
      }
    }
    return { backStacks: back, frontStacks: front };
  }, [sortedCells, placementY]);

  const previewCells = useMemo(
    () => sortedCells.filter((c) => c.previewState !== 'NONE'),
    [sortedCells],
  );
  const previewSignature = useMemo(
    () => previewCells.map((c) => `${c.key}:${c.previewState}`).join('|'),
    [previewCells],
  );

  const backStackKeySet = useMemo(
    () => new Set(backStacks.map((cell) => cell.key)),
    [backStacks],
  );

  const cellByKey = useMemo(() => {
    const map = new Map<string, SortCellViewDTO>();
    for (const cell of sortedCells) {
      map.set(cell.key, cell);
    }
    return map;
  }, [sortedCells]);

  const boardView: BoardViewDTO<StackedTileVisual> = useMemo(() => {
    const cellRadius = SORT_BOARD_HEX_SIZE * STANDARD_HEX_INSET_RATIO;
    const viewCells: BoardCellViewDTO<StackedTileVisual>[] = sortedCells.map((cell) => {
      const centerPt = pointyHexAxialToCenter(cell.q, cell.r, SORT_BOARD_HEX_SIZE);
      const vertices = buildPointyHexVertices(centerPt.x, centerPt.y, cellRadius);
      const hasBackStack = backStackKeySet.has(cell.key) && cell.tiles.length > 0;

      if (!hasBackStack) {
        return {
          coordKey: cell.key,
          center: centerPt,
          radius: cellRadius,
          vertices,
          cellState: 'empty',
          occupied: false,
          highlight: 'none',
          interactive: true,
          visual: undefined,
        };
      }

      const isFlashing = flashActive && cell.justCleared;
      const visibleTiles = cell.tiles.slice(-MAX_VISIBLE_LAYERS);
      const layers = visibleTiles.map((colorKey) =>
        isFlashing ? LINES_CLEAR_GOLD_FILL : resolvePieceColor(colorKey, theme),
      );
      const topColor = layers[layers.length - 1] ?? theme.primary;

      return {
        coordKey: cell.key,
        center: centerPt,
        radius: cellRadius,
        vertices,
        cellState: 'empty',
        occupied: true,
        highlight: 'none',
        interactive: true,
        visual: {
          count: cell.tiles.length,
          layers,
          topFill: topColor,
          badgeLabel: String(countTopRun(cell.tiles)),
          badgeTextColor: topColor,
          layerStrokeColor: isFlashing ? LINES_CLEAR_GOLD_STROKE : undefined,
        },
      };
    });

    return {
      geometryId: POINTY_HEX_GEOMETRY_ID,
      bounds: SORT_BOARD_BOUNDS,
      cells: viewCells,
      cellCount: viewCells.length,
      occupiedCount: viewCells.filter((c) => c.occupied).length,
    };
  }, [backStackKeySet, flashActive, sortedCells, theme]);

  return (
    <View
      style={styles.container}
      onLayout={(evt) => {
        const nextWidth = evt.nativeEvent.layout.width;
        if (nextWidth > 0) {
          setContainerSize(nextWidth);
        }
      }}
    >
      {/* Layer 1 & 2: Shared GameBoardView + PolygonCellShapeRenderer + StackedTileContentRenderer */}
      <GameBoardView
        testID="sort-board-view"
        board={boardView}
        width={containerSize}
        height={containerSize}
        paddingRatio={0}
        theme={theme}
        contentRenderer={SORT_STACK_CONTENT_RENDERER}
        accessibilityLabel="sort-game-board"
        onCellPress={(coordKey) => {
          const target = cellByKey.get(coordKey);
          if (target) {
            onCellPress(target.q, target.r);
          }
        }}
      />

      {/* Layer 3: Hover/drag placement preview using shared HexPreviewTileSvg */}
      {previewCells.length > 0 ? (
        <View pointerEvents="none" style={styles.overlayLayer}>
          <AnimatedFade
            key={`preview-${previewSignature}`}
            triggerKey={`preview-${previewSignature}`}
            animateOnMount
            fromOpacity={0.35}
            fromScale={0.97}
            durationMs={reduceMotion ? 0 : 110}
            style={styles.overlayLayer}
          >
            <Svg
              width="100%"
              height="100%"
              viewBox={`0 0 ${SORT_BOARD_VIEW_SIZE} ${SORT_BOARD_VIEW_SIZE}`}
              style={styles.svg}
            >
              {previewCells.map((cell) => {
                const { x, y } = sortAxialToPixel(cell.q, cell.r);
                return (
                  <HexPreviewTileSvg
                    key={`preview-${cell.key}`}
                    cx={centerX + x}
                    cy={centerY + y}
                    radius={DRAW_RADIUS}
                    isValid={cell.previewState === 'VALID'}
                    theme={theme}
                  />
                );
              })}
            </Svg>
          </AnimatedFade>
        </View>
      ) : null}

      {/* Layer 4: Smooth drop-in placement animation (sandwiched behind frontStacks) */}
      {activePlacement ? (
        <PlacementDropOverlay
          key={activePlacement.id}
          placement={activePlacement}
          containerSize={containerSize}
          isDark={isDark}
          theme={theme}
          reduceMotion={reduceMotion}
        />
      ) : null}

      {/* Layer 4b: Existing stacks strictly in front of the dropping placement */}
      {frontStacks.length > 0 ? (
        <View pointerEvents="none" style={styles.frontStacksLayer}>
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${SORT_BOARD_VIEW_SIZE} ${SORT_BOARD_VIEW_SIZE}`}
            style={styles.svg}
          >
            {frontStacks.map((cell) => {
              const { x, y } = sortAxialToPixel(cell.q, cell.r);
              const isFlashing = flashActive && cell.justCleared;
              return (
                <HexTileStackSvg
                  key={`front-stack-${cell.key}`}
                  cx={centerX + x}
                  baseCy={centerY + y}
                  radius={DRAW_RADIUS}
                  tiles={cell.tiles}
                  layerStepY={STACK_LAYER_STEP_Y}
                  maxVisibleLayers={MAX_VISIBLE_LAYERS}
                  badgeText={String(countTopRun(cell.tiles))}
                  theme={theme}
                  isDark={isDark}
                  isFlashing={isFlashing}
                />
              );
            })}
          </Svg>
        </View>
      ) : null}

      {/* Layer 5: Animated unstack -> fly -> stack transfer */}
      {activeTransfer ? (
        <TransferFlightOverlay
          key={activeTransfer.id}
          transfer={activeTransfer}
          containerSize={containerSize}
          isDark={isDark}
          theme={theme}
          reduceMotion={reduceMotion}
        />
      ) : null}

      {/* Layer 6: Smooth vanish-on-restart animation for previously placed stacks */}
      {vanishingStacks.length > 0 ? (
        <View pointerEvents="none" style={styles.overlayLayer}>
          {vanishingStacks.map((cell) => {
            const scale = containerSize / SORT_BOARD_VIEW_SIZE;
            const cellPx = sortAxialToPixel(cell.q, cell.r);
            const visibleCount = Math.min(MAX_VISIBLE_LAYERS, Math.max(1, cell.tiles.length));
            const stackSpan = (visibleCount - 1) * STACK_LAYER_STEP_Y;
            const boxSize = CLEAR_SVG_SIZE * scale;
            const halfBox = boxSize / 2;
            const originX = (centerX + cellPx.x) * scale - halfBox;
            const originY = (centerY + cellPx.y - stackSpan / 2) * scale - halfBox;
            const svgCenter = CLEAR_SVG_SIZE / 2;
            const baseCy = svgCenter + stackSpan / 2;
            return (
              <AnimatedClearPop
                key={`sort-vanish-${vanishEpoch}-${cell.key}`}
                triggerKey={`sort-vanish-${vanishEpoch}-${cell.key}`}
                originX={originX}
                originY={originY}
                liftDistance={10 * scale}
                durationMs={RESTART_VANISH_MS}
                reduceMotion={reduceMotion}
                accessibilityLabel="sort-restart-vanish"
                style={[styles.flightContainer, { width: boxSize, height: boxSize }]}
              >
                <Svg
                  width="100%"
                  height="100%"
                  viewBox={`0 0 ${CLEAR_SVG_SIZE} ${CLEAR_SVG_SIZE}`}
                >
                  <HexTileStackSvg
                    cx={svgCenter}
                    baseCy={baseCy}
                    radius={DRAW_RADIUS}
                    tiles={cell.tiles}
                    layerStepY={STACK_LAYER_STEP_Y}
                    maxVisibleLayers={MAX_VISIBLE_LAYERS}
                    badgeText={String(countTopRun(cell.tiles))}
                    theme={theme}
                    isDark={isDark}
                  />
                </Svg>
              </AnimatedClearPop>
            );
          })}
        </View>
      ) : null}

      {/* Layer 5: Smooth pop-and-fade stack clear animation */}
      {activeClear ? (
        <ClearPopOverlay
          key={activeClear.id}
          clearAnim={activeClear}
          containerSize={containerSize}
          isDark={isDark}
          theme={theme}
          reduceMotion={reduceMotion}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 1,
    position: 'relative',
  },
  svg: {
    width: '100%',
    height: '100%',
  },
  overlayLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  placementContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 10,
  },
  frontStacksLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 15,
  },
  flightContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 20,
  },
});
