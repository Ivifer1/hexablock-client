import { StyleSheet, View } from 'react-native';
import Svg, { G, Polygon, Text as SvgText } from 'react-native-svg';
import type { RoguelikeCellDTO } from '../../application/dtos';
import {
  axialToPixel,
  CELL_COLOR_PALETTE,
  hexPolygonPoints,
} from '../game/HexBoardSvg';
import type { Theme } from '../theme';

export const RELIC_BOARD_VIEW_WIDTH = 340;
export const RELIC_BOARD_VIEW_HEIGHT = 316;
export const RELIC_BOARD_HEX_SIZE = 22;

interface RelicBoardViewProps {
  readonly cells: readonly RoguelikeCellDTO[];
  readonly hoverKey: string | null;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onCellPress: (q: number, r: number) => void;
}

export function RelicBoardView({
  cells,
  hoverKey,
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
          const isHoveredEmpty = hoverKey === cell.key && !cell.frozen && !cell.color;
          let fill = emptyFill;
          let fillOpacity = 1;
          let stroke = emptyStroke;
          let strokeWidth = 1.4;

          if (cell.frozen) {
            fill = '#DC2626';
            fillOpacity = 0.2;
            stroke = '#DC2626';
            strokeWidth = 2;
          } else if (cell.color) {
            fill = CELL_COLOR_PALETTE[cell.color] ?? '#E11D48';
            stroke = cell.isInPattern ? '#F59E0B' : filledStroke;
            strokeWidth = cell.isInPattern ? 3.2 : 1.8;
          } else if (isHoveredEmpty) {
            fill = '#10B981';
            fillOpacity = 0.32;
            stroke = '#10B981';
            strokeWidth = 2.6;
          }

          const label = cell.frozen
            ? '×'
            : cell.value !== null
              ? String(cell.value)
              : '';

          return (
            <G key={cell.key} onPress={() => onCellPress(cell.q, cell.r)}>
              <Polygon
                points={hexPolygonPoints(x, y, RELIC_BOARD_HEX_SIZE - 2)}
                fill={fill}
                fillOpacity={fillOpacity}
                stroke={stroke}
                strokeWidth={strokeWidth}
              />
              {label ? (
                <SvgText
                  x={x}
                  y={y + 4}
                  fontSize={cell.frozen ? 13 : 11}
                  fontWeight="800"
                  fill={cell.frozen ? '#DC2626' : '#FFFFFF'}
                  textAnchor="middle"
                >
                  {label}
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
    flex: 1,
    width: '100%',
    maxWidth: 340,
    minHeight: 220,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    width: '100%',
    height: '100%',
  },
});
