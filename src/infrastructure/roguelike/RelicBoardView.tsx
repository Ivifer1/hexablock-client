import { memo, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Text as SvgText } from 'react-native-svg';
import type { RoguelikeCellDTO } from '../../application/dtos';
import { resolveEmptyHexStyle } from '../board/HexCellStyle';
import {
  LiveBoardPreviewOverlay,
  type BoardPreviewController,
} from '../game/BoardPreviewGlideOverlay';
import {
  axialToPixel,
  CELL_COLOR_PALETTE,
  HexEmptyCellSvg,
  HexFilledTileSvg,
} from '../game/HexTileSvg';
import { useBoardCellTransitions } from '../game/useBoardCellTransitions';
import { AnimatedClearPop, AnimatedFade, MOTION_SPRINGS, useReducedMotion } from '../motion';
import { blendHex, TINT_RATIO, type Theme } from '../theme';

export const RELIC_BOARD_VIEW_WIDTH = 276;
export const RELIC_BOARD_VIEW_HEIGHT = 248;
export const RELIC_BOARD_HEX_SIZE = 22;

const POP_BOX_SVG_SIZE = 52;
const TILE_ENTER_DURATION_MS = 180;
const TILE_EXIT_DURATION_MS = 210;
const TILE_EXIT_LIFT_DISTANCE = 10;

const getRelicCellKey = (cell: RoguelikeCellDTO): string => cell.key;
const isRelicCellOccupied = (cell: RoguelikeCellDTO): boolean => cell.color !== null;
const getRelicCellVisualSig = (cell: RoguelikeCellDTO): string =>
  `${cell.color ?? ''}:${cell.value ?? ''}`;

interface RelicBoardViewProps {
  readonly cells: readonly RoguelikeCellDTO[];
  readonly hoverKey?: string | null;
  readonly previewController?: BoardPreviewController;
  readonly hideBoardTiles: boolean;
  readonly disabledColor: string | null;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onCellPress: (q: number, r: number) => void;
}

interface CellVisuals {
  readonly isEmpty: boolean;
  readonly fill: string;
  readonly fillOpacity: number;
  readonly strokeOverride?: string;
  readonly strokeWidthOverride?: number;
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
  },
): CellVisuals {
  const { theme, isDark } = opts;
  const hiddenTileFill = theme.textTertiary;
  const emptyStyle = resolveEmptyHexStyle(theme, isDark);

  if (cell.frozen) {
    return {
      isEmpty: false,
      fill: blendHex(theme.surfaceSubdued, theme.danger, TINT_RATIO.soft),
      fillOpacity: 1,
      strokeOverride: theme.danger,
      label: '×',
      labelColor: theme.danger,
    };
  }
  if (cell.color) {
    if (opts.hideBoardTiles) {
      return {
        isEmpty: false,
        fill: hiddenTileFill,
        fillOpacity: 1,
        label: '?',
        labelColor: theme.primaryFg,
      };
    }
    const isDebuffed = opts.disabledColor === cell.color;
    const baseFill = CELL_COLOR_PALETTE[cell.color] ?? theme.modeAccents.rose ?? theme.primary;
    const patternStroke = theme.modeAccents.amber ?? theme.warning;
    return {
      isEmpty: false,
      fill: baseFill,
      fillOpacity: isDebuffed ? 0.38 : 1,
      strokeOverride: cell.isInPattern ? patternStroke : undefined,
      strokeWidthOverride: cell.isInPattern ? 2.8 : undefined,
      label: isDebuffed ? '0' : cell.value !== null ? String(cell.value) : '',
      labelColor: theme.primaryFg,
    };
  }
  if (opts.hoverKey === cell.key) {
    const hoverAccent = theme.modeAccents.emerald ?? theme.success;
    return {
      isEmpty: false,
      fill: blendHex(emptyStyle.fill, hoverAccent, TINT_RATIO.strong),
      fillOpacity: 1,
      strokeOverride: hoverAccent,
      strokeWidthOverride: 2.4,
      label: '',
      labelColor: theme.primaryFg,
    };
  }
  return {
    isEmpty: true,
    fill: emptyStyle.fill,
    fillOpacity: 1,
    label: '',
    labelColor: theme.primaryFg,
  };
}

interface RelicBaseBoardSvgProps {
  readonly cells: readonly RoguelikeCellDTO[];
  readonly baseSignature: string;
  readonly enteringKeys: ReadonlySet<string>;
  readonly hideBoardTiles: boolean;
  readonly disabledColor: string | null;
  readonly hexRadius: number;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onCellPress: (q: number, r: number) => void;
}

const RelicBaseBoardSvg = memo(
  function RelicBaseBoardSvg({
    cells,
    enteringKeys,
    hideBoardTiles,
    disabledColor,
    hexRadius,
    theme,
    isDark,
    onCellPress,
  }: RelicBaseBoardSvgProps) {
    return (
      <Svg
        width="100%"
        height="100%"
        viewBox={`${-RELIC_BOARD_VIEW_WIDTH / 2} ${-RELIC_BOARD_VIEW_HEIGHT / 2} ${RELIC_BOARD_VIEW_WIDTH} ${RELIC_BOARD_VIEW_HEIGHT}`}
        style={styles.svg}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, RELIC_BOARD_HEX_SIZE);
          const isEntering = enteringKeys.has(cell.key);
          const vis = isEntering
            ? null
            : resolveCellVisuals(cell, {
                hoverKey: null,
                hideBoardTiles,
                disabledColor,
                theme,
                isDark,
              });
          return (
            <G key={cell.key} onPress={() => onCellPress(cell.q, cell.r)}>
              {!vis || vis.isEmpty ? (
                <HexEmptyCellSvg
                  cx={x}
                  cy={y}
                  radius={hexRadius}
                  theme={theme}
                  isDark={isDark}
                />
              ) : (
                <HexFilledTileSvg
                  cx={x}
                  cy={y}
                  radius={hexRadius}
                  colorKey={cell.color ?? 'rose'}
                  fillOverride={vis.fill}
                  fillOpacity={vis.fillOpacity}
                  strokeOverride={vis.strokeOverride}
                  strokeWidthOverride={vis.strokeWidthOverride}
                  theme={theme}
                  isDark={isDark}
                />
              )}
              {vis?.label ? (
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
    );
  },
  (prev, next) =>
    prev.baseSignature === next.baseSignature &&
    prev.hideBoardTiles === next.hideBoardTiles &&
    prev.disabledColor === next.disabledColor &&
    prev.theme === next.theme &&
    prev.isDark === next.isDark &&
    prev.onCellPress === next.onCellPress,
);

export function RelicBoardView({
  cells,
  hoverKey = null,
  previewController,
  hideBoardTiles,
  disabledColor,
  theme,
  isDark,
  onCellPress,
}: RelicBoardViewProps) {
  const reduceMotion = useReducedMotion();
  const [boardSize, setBoardSize] = useState({ width: RELIC_BOARD_VIEW_WIDTH, height: RELIC_BOARD_VIEW_HEIGHT });
  const {
    enteringCells,
    enteringKeys,
    exitingCells,
    enterEpoch,
    exitEpoch,
  } = useBoardCellTransitions({
    cells,
    getKey: getRelicCellKey,
    isOccupied: isRelicCellOccupied,
    getVisualSignature: getRelicCellVisualSig,
    enterDurationMs: TILE_ENTER_DURATION_MS,
    exitDurationMs: TILE_EXIT_DURATION_MS,
    reduceMotion,
  });

  const hexRadius = RELIC_BOARD_HEX_SIZE - 1.8;
  const scaleX = boardSize.width / RELIC_BOARD_VIEW_WIDTH;
  const scaleY = boardSize.height / RELIC_BOARD_VIEW_HEIGHT;
  const popWidth = POP_BOX_SVG_SIZE * scaleX;
  const popHeight = POP_BOX_SVG_SIZE * scaleY;

  const baseSignature = useMemo(
    () =>
      cells
        .map(
          (c) =>
            `${c.key}:${c.color ?? ''}:${c.value ?? ''}:${c.frozen ? 1 : 0}:${c.isInPattern ? 1 : 0}:${enteringKeys.has(c.key) ? 1 : 0}`,
        )
        .join('|'),
    [cells, enteringKeys],
  );

  const fallbackPreviewCells = useMemo(() => {
    if (!hoverKey) return [];
    const match = cells.find((c) => c.key === hoverKey);
    if (!match) return [];
    const { x, y } = axialToPixel(match.q, match.r, RELIC_BOARD_HEX_SIZE);
    return [
      {
        x: RELIC_BOARD_VIEW_WIDTH / 2 + x,
        y: RELIC_BOARD_VIEW_HEIGHT / 2 + y,
        isValid: match.color === null && !match.frozen,
      },
    ];
  }, [cells, hoverKey]);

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
      <RelicBaseBoardSvg
        cells={cells}
        baseSignature={baseSignature}
        enteringKeys={enteringKeys}
        hideBoardTiles={hideBoardTiles}
        disabledColor={disabledColor}
        hexRadius={hexRadius}
        theme={theme}
        isDark={isDark}
        onCellPress={onCellPress}
      />

      <LiveBoardPreviewOverlay
        controller={previewController}
        fallbackCells={fallbackPreviewCells}
        drawRadius={hexRadius}
        scale={scaleX}
        theme={theme}
        reduceMotion={reduceMotion}
      />

      {enteringCells.length > 0 ? (
        <View pointerEvents="none" style={styles.popOverlayRoot}>
          {enteringCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, RELIC_BOARD_HEX_SIZE);
            const vis = resolveCellVisuals(cell, {
              hoverKey: null,
              hideBoardTiles,
              disabledColor,
              theme,
              isDark,
            });
            const left = (x + RELIC_BOARD_VIEW_WIDTH / 2) * scaleX - popWidth / 2;
            const top = (y + RELIC_BOARD_VIEW_HEIGHT / 2) * scaleY - popHeight / 2;
            return (
              <AnimatedFade
                key={`relic-enter-${enterEpoch}-${cell.key}`}
                triggerKey={`relic-enter-${enterEpoch}-${cell.key}`}
                animateOnMount
                fromOpacity={0.25}
                fromScale={0.52}
                spring={MOTION_SPRINGS.snappy}
                durationMs={TILE_ENTER_DURATION_MS}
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
                  <HexFilledTileSvg
                    cx={0}
                    cy={0}
                    radius={hexRadius}
                    colorKey={cell.color ?? 'rose'}
                    fillOverride={vis.fill}
                    fillOpacity={vis.fillOpacity}
                    strokeOverride={vis.strokeOverride}
                    strokeWidthOverride={vis.strokeWidthOverride}
                    theme={theme}
                    isDark={isDark}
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

      {exitingCells.length > 0 ? (
        <View pointerEvents="none" style={styles.popOverlayRoot}>
          {exitingCells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, RELIC_BOARD_HEX_SIZE);
            const vis = resolveCellVisuals(cell, {
              hoverKey: null,
              hideBoardTiles,
              disabledColor,
              theme,
              isDark,
            });
            const left = (x + RELIC_BOARD_VIEW_WIDTH / 2) * scaleX - popWidth / 2;
            const top = (y + RELIC_BOARD_VIEW_HEIGHT / 2) * scaleY - popHeight / 2;
            return (
              <AnimatedClearPop
                key={`relic-exit-${exitEpoch}-${cell.key}`}
                triggerKey={`relic-exit-${exitEpoch}-${cell.key}`}
                originX={left}
                originY={top}
                liftDistance={TILE_EXIT_LIFT_DISTANCE * scaleY}
                durationMs={TILE_EXIT_DURATION_MS}
                reduceMotion={reduceMotion}
                accessibilityLabel="relic-tile-exit"
                style={[styles.popTileBox, { width: popWidth, height: popHeight }]}
              >
                <Svg
                  width="100%"
                  height="100%"
                  viewBox={`${-POP_BOX_SVG_SIZE / 2} ${-POP_BOX_SVG_SIZE / 2} ${POP_BOX_SVG_SIZE} ${POP_BOX_SVG_SIZE}`}
                >
                  <HexFilledTileSvg
                    cx={0}
                    cy={0}
                    radius={hexRadius}
                    colorKey={cell.color ?? 'rose'}
                    fillOverride={vis.fill}
                    fillOpacity={vis.fillOpacity}
                    strokeOverride={vis.strokeOverride}
                    strokeWidthOverride={vis.strokeWidthOverride}
                    theme={theme}
                    isDark={isDark}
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
              </AnimatedClearPop>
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
