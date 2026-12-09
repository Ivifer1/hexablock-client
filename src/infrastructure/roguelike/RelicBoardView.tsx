import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import type { RoguelikeCellDTO } from '../../application/dtos';
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import {
  axialToPixel,
  CELL_COLOR_PALETTE,
  resolvePieceBorderColor,
} from '../game/HexBoardSvg';
import { AnimatedFade, MOTION_SPRINGS, useReducedMotion } from '../motion';
import { blendHex, TINT_RATIO, type Theme } from '../theme';

export const RELIC_BOARD_VIEW_WIDTH = 276;
export const RELIC_BOARD_VIEW_HEIGHT = 248;
export const RELIC_BOARD_HEX_SIZE = 22;

const POP_BOX_SVG_SIZE = 52;
const TILE_POP_DURATION_MS = 180;

interface RelicBoardViewProps {
  readonly cells: readonly RoguelikeCellDTO[];
  readonly hoverKey: string | null;
  readonly hideBoardTiles: boolean;
  readonly disabledColor: string | null;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onCellPress: (q: number, r: number) => void;
}

interface CellVisuals {
  readonly fill: string;
  readonly fillOpacity: number;
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly label: string;
  readonly labelColor: string;
}

function resolveCellVisuals(
  cell: RoguelikeCellDTO,
  opts: {
    hoverKey: string | null;
    hideBoardTiles: boolean;
    disabledColor: string | null;
    theme: Theme;
    isDark: boolean;
    emptyFill: string;
    emptyStroke: string;
  },
): CellVisuals {
  const { theme, isDark } = opts;
  const hiddenTileFill = theme.textTertiary;

  if (cell.frozen) {
    return {
      fill: blendHex(theme.surfaceSubdued, theme.danger, TINT_RATIO.soft),
      fillOpacity: 1,
      stroke: theme.danger,
      strokeWidth: 1.8,
      label: '×',
      labelColor: theme.danger,
    };
  }
  if (cell.color) {
    if (opts.hideBoardTiles) {
      return {
        fill: hiddenTileFill,
        fillOpacity: 1,
        stroke: resolvePieceBorderColor(hiddenTileFill, isDark),
        strokeWidth: 1.6,
        label: '?',
        labelColor: theme.primaryFg,
      };
    }
    const isDebuffed = opts.disabledColor === cell.color;
    const baseFill = CELL_COLOR_PALETTE[cell.color] ?? theme.modeAccents.rose ?? theme.primary;
    const patternStroke = theme.modeAccents.amber ?? theme.warning;
    return {
      fill: baseFill,
      fillOpacity: isDebuffed ? 0.38 : 1,
      stroke: cell.isInPattern ? patternStroke : resolvePieceBorderColor(baseFill, isDark),
      strokeWidth: cell.isInPattern ? 2.8 : 1.5,
      label: isDebuffed ? '0' : cell.value !== null ? String(cell.value) : '',
      labelColor: theme.primaryFg,
    };
  }
  if (opts.hoverKey === cell.key) {
    const hoverAccent = theme.modeAccents.emerald ?? theme.success;
    return {
      fill: blendHex(opts.emptyFill, hoverAccent, TINT_RATIO.strong),
      fillOpacity: 1,
      stroke: hoverAccent,
      strokeWidth: 2.4,
      label: '',
      labelColor: theme.primaryFg,
    };
  }
  return {
    fill: opts.emptyFill,
    fillOpacity: 1,
    stroke: opts.emptyStroke,
    strokeWidth: 1.3,
    label: '',
    labelColor: theme.primaryFg,
  };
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
  const [boardSize, setBoardSize] = useState({ width: RELIC_BOARD_VIEW_WIDTH, height: RELIC_BOARD_VIEW_HEIGHT });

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
    const nextOccupied = new Set(cells.filter((c) => c.color !== null).map((c) => c.key));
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

  const emptyFill = isDark
    ? blendHex(theme.bg, theme.surface, 0.55)
    : theme.surfaceSubdued;
  const emptyStroke = isDark ? theme.borderStrong : theme.borderDefault;

  const scaleX = boardSize.width / RELIC_BOARD_VIEW_WIDTH;
  const scaleY = boardSize.height / RELIC_BOARD_VIEW_HEIGHT;
  const popWidth = POP_BOX_SVG_SIZE * scaleX;
  const popHeight = POP_BOX_SVG_SIZE * scaleY;

  return (
    <View
      style={styles.container}
      accessibilityLabel="hexa-relic-board"
      onLayout={(evt) => {
        const { width, height } = evt.nativeEvent.layout;
        if (width > 0 && height > 0) {
          setBoardSize({ width, height });
        }
      }}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`${-RELIC_BOARD_VIEW_WIDTH / 2} ${-RELIC_BOARD_VIEW_HEIGHT / 2} ${RELIC_BOARD_VIEW_WIDTH} ${RELIC_BOARD_VIEW_HEIGHT}`}
        style={styles.svg}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, RELIC_BOARD_HEX_SIZE);
          const isPopping = poppingKeys.has(cell.key);
          const vis = isPopping
            ? {
                fill: emptyFill,
                fillOpacity: 1,
                stroke: emptyStroke,
                strokeWidth: 1.3,
                label: '',
                labelColor: theme.primaryFg,
              }
            : resolveCellVisuals(cell, {
                hoverKey,
                hideBoardTiles,
                disabledColor,
                theme,
                isDark,
                emptyFill,
                emptyStroke,
              });
          return (
            <G key={cell.key} onPress={() => onCellPress(cell.q, cell.r)}>
              <Path
                d={buildRoundedHexPath(x, y, RELIC_BOARD_HEX_SIZE - 1.8)}
                fill={vis.fill}
                fillOpacity={vis.fillOpacity}
                stroke={vis.stroke}
                strokeWidth={vis.strokeWidth}
                strokeLinejoin="round"
              />
              {vis.label ? (
                <SvgText
                  x={x}
                  y={y + 4.5}
                  fontSize={cell.frozen ? 14 : 12}
                  fontWeight="800"
                  fill={vis.labelColor}
                  textAnchor="middle"
                >
                  {vis.label}
                </SvgText>
              ) : null}
            </G>
          );
        })}
      </Svg>

      {poppingCells.length > 0 ? (
        <View pointerEvents="none" style={styles.popOverlayRoot}>
          {poppingCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, RELIC_BOARD_HEX_SIZE);
            const vis = resolveCellVisuals(cell, {
              hoverKey: null,
              hideBoardTiles,
              disabledColor,
              theme,
              isDark,
              emptyFill,
              emptyStroke,
            });
            const left = (x + RELIC_BOARD_VIEW_WIDTH / 2) * scaleX - popWidth / 2;
            const top = (y + RELIC_BOARD_VIEW_HEIGHT / 2) * scaleY - popHeight / 2;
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
                  { left, top, width: popWidth, height: popHeight },
                ]}
              >
                <Svg
                  width="100%"
                  height="100%"
                  viewBox={`${-POP_BOX_SVG_SIZE / 2} ${-POP_BOX_SVG_SIZE / 2} ${POP_BOX_SVG_SIZE} ${POP_BOX_SVG_SIZE}`}
                >
                  <Path
                    d={buildRoundedHexPath(0, 0, RELIC_BOARD_HEX_SIZE - 1.8)}
                    fill={vis.fill}
                    fillOpacity={vis.fillOpacity}
                    stroke={vis.stroke}
                    strokeWidth={vis.strokeWidth}
                    strokeLinejoin="round"
                  />
                  {vis.label ? (
                    <SvgText
                      x={0}
                      y={4.5}
                      fontSize={12}
                      fontWeight="800"
                      fill={vis.labelColor}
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
    maxWidth: 320,
    aspectRatio: RELIC_BOARD_VIEW_WIDTH / RELIC_BOARD_VIEW_HEIGHT,
    maxHeight: 268,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  svg: {
    width: '100%',
    height: '100%',
  },
  popOverlayRoot: {
    position: 'absolute',
    inset: 0,
  },
  popTileBox: {
    position: 'absolute',
  },
});
