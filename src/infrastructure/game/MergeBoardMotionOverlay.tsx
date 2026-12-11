import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import type {
  BoardCellViewDTO,
  BoardViewDTO,
  MergeTurnTransitionDTO,
  NumericTileVisualDTO,
} from '../../application/dtos';
import {
  STANDARD_HEX_CORNER_RADIUS_RATIO,
  boardPointToScreenPoint,
  buildRoundedPolygonPath,
  computeBoardViewport,
} from '../board/BoardViewportMath';
import { AnimatedTilePop, AnimatedTileSlide, MOTION_SPRINGS } from '../motion';
import type { Theme } from '../theme';

export const MERGE_SLIDE_DURATION_MS = 110;
export const MERGE_POP_DELAY_MS = 85;
export const MERGE_TURN_ANIMATION_TOTAL_MS = 220;

const CORNER_RADIUS_RATIO = STANDARD_HEX_CORNER_RADIUS_RATIO;
const HEX_STROKE_WIDTH = 1.5;

function computeTileFontSize(radius: number, label: string): number {
  const length = label.length;
  if (length <= 1) {
    return Math.max(10, radius * 0.68);
  }
  if (length === 2) {
    return Math.max(9, radius * 0.58);
  }
  if (length === 3) {
    return Math.max(8, radius * 0.48);
  }
  return Math.max(7, radius * 0.4);
}

/**
 * Masks destination cells that are currently being animated in the motion
 * overlay so the static GameBoardView renders empty hex slots underneath
 * without duplicating moving, merged, or newly spawned tiles.
 */
export function maskAnimatedBoardCells(
  board: BoardViewDTO<NumericTileVisualDTO>,
  transition: MergeTurnTransitionDTO | null,
): BoardViewDTO<NumericTileVisualDTO> {
  if (!transition) {
    return board;
  }

  const hiddenKeys = new Set<string>();
  for (const slide of transition.slides) {
    hiddenKeys.add(slide.toKey);
  }
  for (const mergedKey of transition.mergedKeys) {
    hiddenKeys.add(mergedKey);
  }
  if (transition.spawnedKey) {
    hiddenKeys.add(transition.spawnedKey);
  }

  if (hiddenKeys.size === 0) {
    return board;
  }

  const maskedCells = board.cells.map((cell) => {
    if (!hiddenKeys.has(cell.coordKey)) {
      return cell;
    }
    return Object.freeze({
      ...cell,
      occupied: false,
      cellState: 'empty' as const,
      highlight: 'none' as const,
      visual: undefined,
    });
  });

  return Object.freeze({
    ...board,
    cells: Object.freeze(maskedCells),
  });
}

interface HexTileGraphicProps {
  readonly cell: BoardCellViewDTO<NumericTileVisualDTO>;
  readonly scale: number;
  readonly boxSize: number;
  readonly visual: NumericTileVisualDTO & { readonly strokeWidth?: number };
  readonly theme: Theme;
}

function HexTileGraphic({ cell, scale, boxSize, visual, theme }: HexTileGraphicProps) {
  const halfBox = boxSize / 2;
  const localVertices = cell.vertices.map((vertex) => ({
    x: halfBox + (vertex.x - cell.center.x) * scale,
    y: halfBox + (vertex.y - cell.center.y) * scale,
  }));
  const path = buildRoundedPolygonPath(localVertices, CORNER_RADIUS_RATIO);
  const label = String(visual.value);
  const fontSize = computeTileFontSize(cell.radius, label) * scale;
  const strokeWidth = (visual.strokeWidth ?? HEX_STROKE_WIDTH) * scale;
  const textFill = visual.textColor ?? theme.primaryFg;

  return (
    <Svg width={boxSize} height={boxSize} viewBox={`0 0 ${boxSize} ${boxSize}`}>
      <Path
        d={path}
        fill={visual.fill}
        stroke={visual.stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <SvgText
        x={halfBox}
        y={halfBox + fontSize * 0.35}
        fill={textFill}
        fontSize={fontSize}
        fontWeight="800"
        textAnchor="middle"
      >
        {label}
      </SvgText>
    </Svg>
  );
}

export interface MergeBoardMotionOverlayProps {
  readonly board: BoardViewDTO<NumericTileVisualDTO>;
  readonly transition: MergeTurnTransitionDTO;
  readonly width: number;
  readonly height: number;
  readonly theme: Theme;
  readonly reduceMotion: boolean;
}

/**
 * MergeBoardMotionOverlay (Infrastructure Layer)
 *
 * Screen-space Reanimated overlay positioned directly over GameBoardView
 * using BoardViewportMath. Animates sliding tiles, merge bounces, and
 * newly spawned tile pops without modifying GameBoardView (OCP).
 */
export function MergeBoardMotionOverlay({
  board,
  transition,
  width,
  height,
  theme,
  reduceMotion,
}: MergeBoardMotionOverlayProps) {
  const viewport = useMemo(
    () => computeBoardViewport(board.bounds, width, height),
    [board.bounds, width, height],
  );

  const cellByKey = useMemo(() => {
    const map = new Map<string, BoardCellViewDTO<NumericTileVisualDTO>>();
    for (const cell of board.cells) {
      map.set(cell.coordKey, cell);
    }
    return map;
  }, [board.cells]);

  const sampleCell = board.cells[0];
  if (!sampleCell) {
    return null;
  }

  const boxSize = Math.ceil(sampleCell.radius * viewport.scale * 2.25);
  const halfBox = boxSize / 2;
  const tileBoxStyle = { width: boxSize, height: boxSize };

  return (
    <View
      testID="merge-motion-overlay"
      pointerEvents="none"
      style={[styles.overlay, { width, height }]}
    >
      {transition.despawnedTile
        ? (() => {
            const despawned = transition.despawnedTile;
            const cell = cellByKey.get(despawned.coordKey);
            if (!cell) {
              return null;
            }
            const screenCenter = boardPointToScreenPoint(cell.center, viewport);
            return (
              <AnimatedTilePop
                key={`${transition.sequenceId}-despawn-${despawned.coordKey}`}
                testID={`merge-despawn-tile-${despawned.coordKey}`}
                x={screenCenter.x - halfBox}
                y={screenCenter.y - halfBox}
                fromScale={1}
                peakScale={0}
                toScale={0.25}
                fromOpacity={1}
                toOpacity={0}
                delayMs={0}
                reduceMotion={reduceMotion}
                style={[styles.tileSlot, tileBoxStyle]}
              >
                <HexTileGraphic
                  cell={cell}
                  scale={viewport.scale}
                  boxSize={boxSize}
                  visual={despawned}
                  theme={theme}
                />
              </AnimatedTilePop>
            );
          })()
        : null}

      {transition.slides.map((slide, index) => {
        const fromCell = cellByKey.get(slide.fromKey);
        const toCell = cellByKey.get(slide.toKey);
        if (!fromCell || !toCell) {
          return null;
        }
        const fromScreen = boardPointToScreenPoint(fromCell.center, viewport);
        const toScreen = boardPointToScreenPoint(toCell.center, viewport);
        return (
          <AnimatedTileSlide
            key={`${transition.sequenceId}-slide-${index}-${slide.fromKey}-${slide.toKey}`}
            testID={`merge-slide-tile-${slide.fromKey}-${slide.toKey}`}
            fromX={fromScreen.x - halfBox}
            fromY={fromScreen.y - halfBox}
            toX={toScreen.x - halfBox}
            toY={toScreen.y - halfBox}
            durationMs={MERGE_SLIDE_DURATION_MS}
            reduceMotion={reduceMotion}
            style={[styles.tileSlot, tileBoxStyle]}
          >
            <HexTileGraphic
              cell={toCell}
              scale={viewport.scale}
              boxSize={boxSize}
              visual={
                toCell.visual && toCell.visual.value === slide.value ? toCell.visual : slide
              }
              theme={theme}
            />
          </AnimatedTileSlide>
        );
      })}

      {transition.mergedKeys.map((coordKey) => {
        const cell = cellByKey.get(coordKey);
        if (!cell?.visual) {
          return null;
        }
        const screenCenter = boardPointToScreenPoint(cell.center, viewport);
        return (
          <AnimatedTilePop
            key={`${transition.sequenceId}-merge-${coordKey}`}
            testID={`merge-pop-tile-${coordKey}`}
            x={screenCenter.x - halfBox}
            y={screenCenter.y - halfBox}
            fromScale={0.82}
            peakScale={1.18}
            fromOpacity={0}
            delayMs={MERGE_POP_DELAY_MS}
            spring={MOTION_SPRINGS.snappy}
            reduceMotion={reduceMotion}
            style={[styles.tileSlot, tileBoxStyle]}
          >
            <HexTileGraphic
              cell={cell}
              scale={viewport.scale}
              boxSize={boxSize}
              visual={cell.visual}
              theme={theme}
            />
          </AnimatedTilePop>
        );
      })}

      {transition.spawnedKey
        ? (() => {
            const cell = cellByKey.get(transition.spawnedKey);
            if (!cell?.visual) {
              return null;
            }
            const screenCenter = boardPointToScreenPoint(cell.center, viewport);
            return (
              <AnimatedTilePop
                key={`${transition.sequenceId}-spawn-${transition.spawnedKey}`}
                testID={`merge-spawn-tile-${transition.spawnedKey}`}
                x={screenCenter.x - halfBox}
                y={screenCenter.y - halfBox}
                fromScale={0.25}
                peakScale={1.08}
                fromOpacity={0}
                delayMs={MERGE_POP_DELAY_MS}
                spring={MOTION_SPRINGS.snappy}
                reduceMotion={reduceMotion}
                style={[styles.tileSlot, tileBoxStyle]}
              >
                <HexTileGraphic
                  cell={cell}
                  scale={viewport.scale}
                  boxSize={boxSize}
                  visual={cell.visual}
                  theme={theme}
                />
              </AnimatedTilePop>
            );
          })()
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  tileSlot: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
