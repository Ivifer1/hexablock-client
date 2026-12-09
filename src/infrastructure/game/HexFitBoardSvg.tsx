import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { FitCellViewDTO } from '../../application/dtos';
import type {
  BoardCellViewDTO,
  BoardViewDTO,
} from '../../application/dtos/board-view.dto';
import {
  POINTY_HEX_GEOMETRY_ID,
  STANDARD_HEX_INSET_RATIO,
  boardPointToScreenPoint,
  buildPointyHexVertices,
  computeBoardViewport,
  computePointyHexBounds,
  pointyHexAxialToCenter,
  pointyHexPointToAxial,
  screenPointToBoardPoint,
} from '../board/BoardViewportMath';
import { GameBoardView } from '../board/GameBoardView';
import { EMPTY_CELL_CONTENT_RENDERER } from '../board/renderers/EmptyCellContentRenderer';
import type { CellVisualSurface } from '../board/PolygonCellShapeRenderer';
import { LIGHT_THEME, type Theme } from '../theme';
import {
  pixelToAxial,
  resolvePieceBorderColor,
  resolvePieceColor,
} from './HexTileSvg';

export const FIT_BOARD_VIEW_SIZE = 340;
const FIT_BOARD_PADDING_RATIO = 0.07;
const FIT_UNIT_HEX_SIZE = 24;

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
    return { hexSize: FIT_UNIT_HEX_SIZE, offsetX: viewSize / 2, offsetY: viewSize / 2 };
  }

  const bounds = computePointyHexBounds(cells, FIT_UNIT_HEX_SIZE);
  const viewport = computeBoardViewport(
    bounds,
    viewSize,
    viewSize,
    FIT_BOARD_PADDING_RATIO,
  );

  return {
    hexSize: FIT_UNIT_HEX_SIZE * viewport.scale,
    offsetX: viewport.offsetX,
    offsetY: viewport.offsetY,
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
}

export function HexFitBoardSvg({
  cells,
  theme = LIGHT_THEME,
  isDark = false,
  accentColor,
  onCellPress,
}: HexFitBoardSvgProps) {
  const boardView: BoardViewDTO<CellVisualSurface> = useMemo(() => {
    const bounds = computePointyHexBounds(cells, FIT_UNIT_HEX_SIZE);
    const cellRadius = FIT_UNIT_HEX_SIZE * STANDARD_HEX_INSET_RATIO;

    const viewCells: BoardCellViewDTO<CellVisualSurface>[] = cells.map((cell) => {
      const center = pointyHexAxialToCenter(cell.q, cell.r, FIT_UNIT_HEX_SIZE);
      const vertices = buildPointyHexVertices(center.x, center.y, cellRadius);

      if (cell.color) {
        const fill = resolvePieceColor(cell.color, theme);
        return {
          coordKey: cell.key,
          center,
          radius: cellRadius,
          vertices,
          cellState: 'occupied',
          occupied: true,
          highlight: 'none',
          interactive: Boolean(onCellPress),
          visual: {
            fill,
            stroke: resolvePieceBorderColor(fill, isDark),
            strokeWidth: 1.8,
          },
        };
      }

      const highlight =
        cell.preview === 'VALID'
          ? 'preview-valid'
          : cell.preview === 'INVALID'
            ? 'preview-invalid'
            : 'none';

      return {
        coordKey: cell.key,
        center,
        radius: cellRadius,
        vertices,
        cellState: 'empty',
        occupied: false,
        highlight,
        interactive: Boolean(onCellPress),
        visual: undefined,
      };
    });

    return {
      geometryId: POINTY_HEX_GEOMETRY_ID,
      bounds,
      cells: viewCells,
      cellCount: viewCells.length,
      occupiedCount: viewCells.filter((c) => c.occupied).length,
    };
  }, [cells, isDark, onCellPress, theme]);

  const viewport = useMemo(
    () =>
      computeBoardViewport(
        boardView.bounds,
        FIT_BOARD_VIEW_SIZE,
        FIT_BOARD_VIEW_SIZE,
        FIT_BOARD_PADDING_RATIO,
      ),
    [boardView.bounds],
  );

  const cellByKey = useMemo(() => {
    const map = new Map<string, FitCellViewDTO>();
    for (const cell of cells) {
      map.set(cell.key, cell);
    }
    return map;
  }, [cells]);

  const hitSize = FIT_UNIT_HEX_SIZE * viewport.scale * 1.5;

  return (
    <View style={styles.container} testID="fit-board-svg">
      <GameBoardView
        testID="fit-board-view"
        board={boardView}
        width={FIT_BOARD_VIEW_SIZE}
        height={FIT_BOARD_VIEW_SIZE}
        paddingRatio={FIT_BOARD_PADDING_RATIO}
        theme={theme}
        accentColor={accentColor}
        contentRenderer={EMPTY_CELL_CONTENT_RENDERER}
        accessibilityLabel="hexa-fit-board"
        onCellPress={
          onCellPress
            ? (coordKey) => {
                const matched = cellByKey.get(coordKey);
                if (matched) onCellPress(matched);
              }
            : undefined
        }
      />

      {onCellPress ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {boardView.cells.map((viewCell) => {
            const cell = cellByKey.get(viewCell.coordKey);
            if (!cell) return null;
            const screenPt = boardPointToScreenPoint(viewCell.center, viewport);
            return (
              <Pressable
                key={`hit-${cell.key}`}
                testID={`fit-cell-${cell.q}-${cell.r}`}
                onPress={() => onCellPress(cell)}
                accessibilityRole="button"
                accessibilityLabel={`Hex cell ${cell.q}, ${cell.r}`}
                style={[
                  styles.hitTarget,
                  {
                    width: hitSize,
                    height: hitSize,
                    left: screenPt.x - hitSize / 2,
                    top: screenPt.y - hitSize / 2,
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

export function fitScreenPointToAxial(
  localX: number,
  localY: number,
  width: number,
  height: number,
  cells: readonly FitCellViewDTO[],
): { readonly q: number; readonly r: number } | null {
  if (cells.length === 0 || width <= 0 || height <= 0) {
    return null;
  }
  const bounds = computePointyHexBounds(cells, FIT_UNIT_HEX_SIZE);
  const viewport = computeBoardViewport(bounds, width, height, FIT_BOARD_PADDING_RATIO);
  const boardPoint = screenPointToBoardPoint({ x: localX, y: localY }, viewport);
  return pointyHexPointToAxial(boardPoint, FIT_UNIT_HEX_SIZE, cells);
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
