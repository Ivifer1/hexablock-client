import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import type { RoguelikeCellDTO } from '../../application/dtos';
import type {
  BoardCellViewDTO,
  BoardViewDTO,
} from '../../application/dtos/board-view.dto';
import {
  POINTY_HEX_GEOMETRY_ID,
  STANDARD_HEX_INSET_RATIO,
  boardPointToScreenPoint,
  buildPointyHexVertices,
  buildRoundedHexPath,
  computeBoardViewport,
  computePointyHexBounds,
  pointyHexAxialToCenter,
  pointyHexPointToAxial,
  screenPointToBoardPoint,
} from '../board/BoardViewportMath';
import { GameBoardView } from '../board/GameBoardView';
import type {
  CellContentRenderContext,
  ICellContentRenderer,
} from '../board/ICellContentRenderer';
import type { CellVisualSurface } from '../board/PolygonCellShapeRenderer';
import {
  CELL_COLOR_PALETTE,
  resolvePieceBorderColor,
} from '../game/HexBoardSvg';
import { AnimatedFade, MOTION_SPRINGS, useReducedMotion } from '../motion';
import { blendHex, TINT_RATIO, type Theme } from '../theme';

export const RELIC_BOARD_VIEW_WIDTH = 276;
export const RELIC_BOARD_VIEW_HEIGHT = 276;
export const RELIC_BOARD_HEX_SIZE = 28;

const RELIC_BOARD_PADDING_RATIO = 0.04;
const TILE_POP_DURATION_MS = 180;

interface RelicCellVisual extends CellVisualSurface {
  readonly label?: string;
  readonly labelColor?: string;
  readonly isFrozen?: boolean;
}

class RelicTileContentRenderer implements ICellContentRenderer<RelicCellVisual> {
  public renderContent({
    cell,
    theme,
  }: CellContentRenderContext<RelicCellVisual>): ReactNode {
    const label = cell.visual?.label;
    if (!label) {
      return null;
    }

    const fontSize = cell.visual?.isFrozen
      ? Math.max(12, cell.radius * 0.62)
      : Math.max(10, cell.radius * 0.56);

    return (
      <SvgText
        testID={`board-cell-relic-label-${cell.coordKey}`}
        x={cell.center.x}
        y={cell.center.y + fontSize * 0.35}
        fontSize={fontSize}
        fontWeight="800"
        fill={cell.visual?.labelColor ?? theme.primaryFg}
        textAnchor="middle"
      >
        {label}
      </SvgText>
    );
  }
}

const RELIC_CONTENT_RENDERER = new RelicTileContentRenderer();

export function relicScreenPointToAxial(
  localX: number,
  localY: number,
  width: number,
  height: number,
  cells: readonly RoguelikeCellDTO[],
): { readonly q: number; readonly r: number } | null {
  if (cells.length === 0 || width <= 0 || height <= 0) {
    return null;
  }
  const bounds = computePointyHexBounds(cells, RELIC_BOARD_HEX_SIZE);
  const viewport = computeBoardViewport(
    bounds,
    width,
    height,
    RELIC_BOARD_PADDING_RATIO,
  );
  const boardPoint = screenPointToBoardPoint({ x: localX, y: localY }, viewport);
  return pointyHexPointToAxial(boardPoint, RELIC_BOARD_HEX_SIZE, cells);
}

interface RelicBoardViewProps {
  readonly cells: readonly RoguelikeCellDTO[];
  readonly hoverKey: string | null;
  readonly hideBoardTiles: boolean;
  readonly disabledColor: string | null;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onCellPress: (q: number, r: number) => void;
}

function resolveRelicCellVisual(
  cell: RoguelikeCellDTO,
  opts: {
    hideBoardTiles: boolean;
    disabledColor: string | null;
    theme: Theme;
    isDark: boolean;
  },
): RelicCellVisual | null {
  const { theme, isDark } = opts;

  if (cell.frozen) {
    return {
      fill: blendHex(theme.surfaceSubdued, theme.danger, TINT_RATIO.soft),
      stroke: theme.danger,
      strokeWidth: 1.8,
      label: '×',
      labelColor: theme.danger,
      isFrozen: true,
    };
  }

  if (cell.color) {
    if (opts.hideBoardTiles) {
      const hiddenTileFill = theme.textTertiary;
      return {
        fill: hiddenTileFill,
        stroke: resolvePieceBorderColor(hiddenTileFill, isDark),
        strokeWidth: 1.6,
        label: '?',
        labelColor: theme.primaryFg,
      };
    }
    const isDebuffed = opts.disabledColor === cell.color;
    const baseFill =
      CELL_COLOR_PALETTE[cell.color] ?? theme.modeAccents.rose ?? theme.primary;
    const patternStroke = theme.modeAccents.amber ?? theme.warning;
    return {
      fill: baseFill,
      opacity: isDebuffed ? 0.38 : 1,
      stroke: cell.isInPattern
        ? patternStroke
        : resolvePieceBorderColor(baseFill, isDark),
      strokeWidth: cell.isInPattern ? 2.6 : 1.6,
      label: isDebuffed ? '0' : cell.value !== null ? String(cell.value) : '',
      labelColor: theme.primaryFg,
    };
  }

  return null;
}

export function RelicBoardView({
  cells,
  hoverKey,
  hideBoardTiles,
  disabledColor,
  theme,
  isDark,
  onCellPress,
}: RelicBoardViewProps) {
  const reduceMotion = useReducedMotion();
  const [boardSize, setBoardSize] = useState({
    width: RELIC_BOARD_VIEW_WIDTH,
    height: RELIC_BOARD_VIEW_HEIGHT,
  });

  const occupiedSignature = cells
    .filter((c) => c.color !== null)
    .map((c) => `${c.key}:${c.color}:${c.value ?? ''}`)
    .join('|');
  const [trackedSignature, setTrackedSignature] = useState(occupiedSignature);
  const [prevOccupiedKeys, setPrevOccupiedKeys] = useState<ReadonlySet<string>>(
    () => new Set(cells.filter((c) => c.color !== null).map((c) => c.key)),
  );
  const [poppingCells, setPoppingCells] = useState<readonly RoguelikeCellDTO[]>([]);
  const [popEpoch, setPopEpoch] = useState(0);

  if (occupiedSignature !== trackedSignature) {
    const nextOccupied = new Set(
      cells.filter((c) => c.color !== null).map((c) => c.key),
    );
    const newlyPlaced = cells.filter(
      (c) => c.color !== null && !prevOccupiedKeys.has(c.key),
    );
    setTrackedSignature(occupiedSignature);
    setPrevOccupiedKeys(nextOccupied);
    if (newlyPlaced.length > 0 && !reduceMotion) {
      setPoppingCells(newlyPlaced);
      setPopEpoch((prev) => prev + 1);
    } else if (newlyPlaced.length === 0 && poppingCells.length > 0) {
      setPoppingCells([]);
    }
  }

  const poppingKeys = useMemo(
    () => new Set(poppingCells.map((c) => c.key)),
    [poppingCells],
  );

  useEffect(() => {
    if (poppingCells.length === 0) return undefined;
    const timer = setTimeout(() => setPoppingCells([]), TILE_POP_DURATION_MS + 30);
    return () => clearTimeout(timer);
  }, [poppingCells]);

  const cellByKey = useMemo(() => {
    const map = new Map<string, RoguelikeCellDTO>();
    for (const cell of cells) {
      map.set(cell.key, cell);
    }
    return map;
  }, [cells]);

  const boardView: BoardViewDTO<RelicCellVisual> = useMemo(() => {
    const bounds = computePointyHexBounds(cells, RELIC_BOARD_HEX_SIZE);
    const cellRadius = RELIC_BOARD_HEX_SIZE * STANDARD_HEX_INSET_RATIO;

    const viewCells: BoardCellViewDTO<RelicCellVisual>[] = cells.map((cell) => {
      const center = pointyHexAxialToCenter(cell.q, cell.r, RELIC_BOARD_HEX_SIZE);
      const vertices = buildPointyHexVertices(center.x, center.y, cellRadius);
      const isPopping = poppingKeys.has(cell.key);
      const visual = isPopping
        ? undefined
        : (resolveRelicCellVisual(cell, {
            hideBoardTiles,
            disabledColor,
            theme,
            isDark,
          }) ?? undefined);
      const isOccupied = !isPopping && Boolean(cell.color || cell.frozen);
      const highlight =
        !isOccupied && hoverKey === cell.key ? 'preview-valid' : 'none';

      return {
        coordKey: cell.key,
        center,
        radius: cellRadius,
        vertices,
        cellState: isOccupied ? 'occupied' : 'empty',
        occupied: isOccupied,
        highlight,
        interactive: true,
        visual,
      };
    });

    return {
      geometryId: POINTY_HEX_GEOMETRY_ID,
      bounds,
      cells: viewCells,
      cellCount: viewCells.length,
      occupiedCount: viewCells.filter((c) => c.occupied).length,
    };
  }, [cells, disabledColor, hideBoardTiles, hoverKey, isDark, poppingKeys, theme]);

  const viewport = useMemo(
    () =>
      computeBoardViewport(
        boardView.bounds,
        boardSize.width,
        boardSize.height,
        RELIC_BOARD_PADDING_RATIO,
      ),
    [boardSize.height, boardSize.width, boardView.bounds],
  );

  const accentColor = theme.modeAccents.rose ?? theme.primary;

  return (
    <View
      style={styles.container}
      onLayout={(evt) => {
        const { width, height } = evt.nativeEvent.layout;
        if (width > 0 && height > 0) {
          setBoardSize({ width, height });
        }
      }}
    >
      <GameBoardView
        testID="relic-board-view"
        board={boardView}
        width={boardSize.width}
        height={boardSize.height}
        paddingRatio={RELIC_BOARD_PADDING_RATIO}
        theme={theme}
        accentColor={accentColor}
        contentRenderer={RELIC_CONTENT_RENDERER}
        accessibilityLabel="hexa-relic-board"
        onCellPress={(coordKey) => {
          const target = cellByKey.get(coordKey);
          if (target) {
            onCellPress(target.q, target.r);
          }
        }}
      />

      {poppingCells.length > 0 ? (
        <View pointerEvents="none" style={styles.popOverlayRoot}>
          {poppingCells.map((cell) => {
            const boardCenter = pointyHexAxialToCenter(
              cell.q,
              cell.r,
              RELIC_BOARD_HEX_SIZE,
            );
            const screenPt = boardPointToScreenPoint(boardCenter, viewport);
            const screenRadius =
              RELIC_BOARD_HEX_SIZE * STANDARD_HEX_INSET_RATIO * viewport.scale;
            const boxSize = Math.ceil(screenRadius * 2.4);
            const vis = resolveRelicCellVisual(cell, {
              hideBoardTiles,
              disabledColor,
              theme,
              isDark,
            });
            if (!vis) return null;
            const fontSize = Math.max(10, screenRadius * 0.56);
            return (
              <AnimatedFade
                key={`pop-${popEpoch}-${cell.key}`}
                triggerKey={`pop-${popEpoch}-${cell.key}`}
                animateOnMount
                fromOpacity={0.25}
                fromScale={0.52}
                spring={MOTION_SPRINGS.snappy}
                durationMs={TILE_POP_DURATION_MS}
                reduceMotion={reduceMotion}
                style={[
                  styles.popTileBox,
                  {
                    left: screenPt.x - boxSize / 2,
                    top: screenPt.y - boxSize / 2,
                    width: boxSize,
                    height: boxSize,
                  },
                ]}
              >
                <Svg
                  width={boxSize}
                  height={boxSize}
                  viewBox={`${-boxSize / 2} ${-boxSize / 2} ${boxSize} ${boxSize}`}
                >
                  <Path
                    d={buildRoundedHexPath(0, 0, screenRadius)}
                    fill={vis.fill ?? theme.primary}
                    fillOpacity={vis.opacity ?? 1}
                    stroke={vis.stroke ?? theme.borderDefault}
                    strokeWidth={vis.strokeWidth ?? 1.6}
                    strokeLinejoin="round"
                  />
                  {vis.label ? (
                    <SvgText
                      x={0}
                      y={fontSize * 0.35}
                      fontSize={fontSize}
                      fontWeight="800"
                      fill={vis.labelColor ?? theme.primaryFg}
                      textAnchor="middle"
                    >
                      {vis.label}
                    </SvgText>
                  ) : null}
                </Svg>
              </AnimatedFade>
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
    maxWidth: 276,
    aspectRatio: 1,
    maxHeight: 268,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  popOverlayRoot: {
    position: 'absolute',
    inset: 0,
  },
  popTileBox: {
    position: 'absolute',
  },
});
