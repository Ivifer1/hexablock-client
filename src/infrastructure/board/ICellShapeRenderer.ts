import type { ReactNode } from 'react';
import type { BoardCellViewDTO } from '../../application/value-objects/board-view.dto';
import type { Theme } from '../theme';

export interface CellShapeRenderContext {
  readonly cell: BoardCellViewDTO<unknown>;
  readonly theme: Theme;
  readonly accentColor: string;
}

/**
 * ICellShapeRenderer (GoF Strategy - Infrastructure Layer)
 *
 * Renders the SVG geometric surface/contour of a single board cell from its
 * projected vertices, logical cellState, and highlight state.
 */
export interface ICellShapeRenderer {
  renderShape(context: CellShapeRenderContext): ReactNode;
}
