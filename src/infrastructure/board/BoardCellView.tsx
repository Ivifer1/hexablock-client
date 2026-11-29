import { G } from 'react-native-svg';
import type { BoardCellViewDTO } from '../../application/value-objects/board-view.dto';
import type { Theme } from '../theme';
import type { ICellContentRenderer } from './ICellContentRenderer';
import type { ICellShapeRenderer } from './ICellShapeRenderer';

export interface BoardCellViewProps<TCellVisual = unknown> {
  readonly cell: BoardCellViewDTO<TCellVisual>;
  readonly theme: Theme;
  readonly accentColor: string;
  readonly shapeRenderer: ICellShapeRenderer;
  readonly contentRenderer: ICellContentRenderer<TCellVisual>;
  readonly onPress?: (coordKey: string) => void;
}

/**
 * BoardCellView<TCellVisual> (Infrastructure Layer)
 *
 * Visual counterpart of a single logical board cell. Geometry-agnostic and
 * variant-agnostic: delegates contour rendering to ICellShapeRenderer and
 * interior visual rendering to ICellContentRenderer.
 */
export function BoardCellView<TCellVisual = unknown>({
  cell,
  theme,
  accentColor,
  shapeRenderer,
  contentRenderer,
  onPress,
}: BoardCellViewProps<TCellVisual>) {
  const handlePress =
    cell.interactive && onPress
      ? () => {
          onPress(cell.coordKey);
        }
      : undefined;

  return (
    <G
      testID={`board-cell-${cell.coordKey}`}
      onPress={handlePress}
      accessible={cell.interactive}
      accessibilityLabel={`cell-${cell.coordKey}-${cell.cellState}`}
    >
      {shapeRenderer.renderShape({ cell, theme, accentColor })}
      {contentRenderer.renderContent({ cell, theme, accentColor })}
    </G>
  );
}
