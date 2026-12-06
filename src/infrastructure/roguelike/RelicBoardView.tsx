import { StyleSheet, View } from 'react-native';
import Svg, { G, Polygon, Text as SvgText } from 'react-native-svg';
import type { RoguelikeCellDTO } from '../../application/dtos';
import {
  axialToPixel,
  CELL_COLOR_PALETTE,
  hexPolygonPoints,
} from '../game/HexBoardSvg';
import type { Theme } from '../theme';

export const RELIC_BOARD_VIEW_WIDTH = 276;
export const RELIC_BOARD_VIEW_HEIGHT = 248;
export const RELIC_BOARD_HEX_SIZE = 22;

const BLIND_TILE_COLOR = '#475569';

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
    emptyFill: string;
    emptyStroke: string;
    filledStroke: string;
  },
): CellVisuals {
  if (cell.frozen) {
    return {
      fill: '#DC2626',
      fillOpacity: 0.2,
      stroke: '#DC2626',
      strokeWidth: 2,
      label: '×',
      labelColor: '#DC2626',
    };
  }
  if (cell.color) {
    if (opts.hideBoardTiles) {
      return {
        fill: BLIND_TILE_COLOR,
        fillOpacity: 1,
        stroke: opts.filledStroke,
        strokeWidth: 1.8,
        label: '?',
        labelColor: '#FFFFFF',
      };
    }
    const isDebuffed = opts.disabledColor === cell.color;
    return {
      fill: CELL_COLOR_PALETTE[cell.color] ?? '#E11D48',
      fillOpacity: isDebuffed ? 0.42 : 1,
      stroke: cell.isInPattern ? '#F59E0B' : opts.filledStroke,
      strokeWidth: cell.isInPattern ? 3.2 : 1.8,
      label: isDebuffed ? '0' : cell.value !== null ? String(cell.value) : '',
      labelColor: '#FFFFFF',
    };
  }
  if (opts.hoverKey === cell.key) {
    return {
      fill: '#10B981',
      fillOpacity: 0.45,
      stroke: '#059669',
      strokeWidth: 3.2,
      label: '',
      labelColor: '#FFFFFF',
    };
  }
  return {
    fill: opts.emptyFill,
    fillOpacity: 1,
    stroke: opts.emptyStroke,
    strokeWidth: 1.4,
    label: '',
    labelColor: '#FFFFFF',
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
  const emptyFill = isDark ? '#1E2332' : theme.surfaceSubdued;
  const emptyStroke = isDark ? '#333A52' : theme.borderStrong;
  const filledStroke = isDark ? '#151821' : '#FFFFFF';

  return (
    <View style={styles.container} accessibilityLabel="hexa-relic-board">
      <Svg
        width="100%"
        height="100%"
        viewBox={`${-RELIC_BOARD_VIEW_WIDTH / 2} ${-RELIC_BOARD_VIEW_HEIGHT / 2} ${RELIC_BOARD_VIEW_WIDTH} ${RELIC_BOARD_VIEW_HEIGHT}`}
        style={styles.svg}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, RELIC_BOARD_HEX_SIZE);
          const vis = resolveCellVisuals(cell, {
            hoverKey,
            hideBoardTiles,
            disabledColor,
            emptyFill,
            emptyStroke,
            filledStroke,
          });
          return (
            <G key={cell.key} onPress={() => onCellPress(cell.q, cell.r)}>
              <Polygon
                points={hexPolygonPoints(x, y, RELIC_BOARD_HEX_SIZE - 2)}
                fill={vis.fill}
                fillOpacity={vis.fillOpacity}
                stroke={vis.stroke}
                strokeWidth={vis.strokeWidth}
              />
              {vis.label ? (
                <SvgText
                  x={x}
                  y={y + 4}
                  fontSize={cell.frozen ? 13 : 11}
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 276,
    height: 198,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    width: '100%',
    height: '100%',
  },
});
