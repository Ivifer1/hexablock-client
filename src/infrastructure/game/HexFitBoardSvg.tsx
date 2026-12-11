import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import type { FitCellViewDTO } from '../../application/dtos';
import { LIGHT_THEME, type Theme } from '../theme';
import {
  HexEmptyCellSvg,
  HexFilledTileSvg,
  HexPreviewTileSvg,
  axialToPixel,
  pixelToAxial,
} from './HexTileSvg';

export const FIT_BOARD_VIEW_SIZE = 340;
const FIT_BOARD_PADDING = 24;
const MAX_FIT_HEX_SIZE = 34;
const MIN_FIT_HEX_SIZE = 15;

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
  const rawHexSize = Math.min(available / Math.max(1, unitWidth), available / Math.max(1, unitHeight));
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
  readonly theme?: Theme;
  readonly isDark?: boolean;
  readonly accentColor?: string;
  readonly onCellPress?: (cell: FitCellViewDTO) => void;
  readonly onCellHoverIn?: (cell: FitCellViewDTO) => void;
  readonly onCellHoverOut?: () => void;
}

export function HexFitBoardSvg({
  cells,
  theme = LIGHT_THEME,
  isDark = false,
  accentColor,
  onCellPress,
  onCellHoverIn,
  onCellHoverOut,
}: HexFitBoardSvgProps) {
  const layout = useMemo(() => computeFitBoardLayout(cells), [cells]);
  const drawRadius = layout.hexSize * 0.93;

  return (
    <View style={styles.container} testID="fit-board-svg">
      <Svg
        width={FIT_BOARD_VIEW_SIZE}
        height={FIT_BOARD_VIEW_SIZE}
        viewBox={`0 0 ${FIT_BOARD_VIEW_SIZE} ${FIT_BOARD_VIEW_SIZE}`}
      >
        {cells.map((cell) => {
          const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
          const cx = layout.offsetX + x;
          const cy = layout.offsetY + y;

          if (cell.color) {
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
          }

          if (cell.preview !== 'NONE') {
            return (
              <HexPreviewTileSvg
                key={cell.key}
                cx={cx}
                cy={cy}
                radius={drawRadius}
                isValid={cell.preview === 'VALID'}
                theme={theme}
              />
            );
          }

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
        })}
      </Svg>

      {onCellPress ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {cells.map((cell) => {
            const { x, y } = axialToPixel(cell.q, cell.r, layout.hexSize);
            const cx = layout.offsetX + x;
            const cy = layout.offsetY + y;
            const hitSize = layout.hexSize * 1.5;
            return (
              <Pressable
                key={`hit-${cell.key}`}
                testID={`fit-cell-${cell.q}-${cell.r}`}
                onPress={() => onCellPress(cell)}
                onHoverIn={onCellHoverIn ? () => onCellHoverIn(cell) : undefined}
                onHoverOut={onCellHoverOut}
                accessibilityRole="button"
                accessibilityLabel={`Hex cell ${cell.q}, ${cell.r}`}
                style={[
                  styles.hitTarget,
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
    width: FIT_BOARD_VIEW_SIZE,
    height: FIT_BOARD_VIEW_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hitTarget: {
    position: 'absolute',
    borderRadius: 999,
  },
});
