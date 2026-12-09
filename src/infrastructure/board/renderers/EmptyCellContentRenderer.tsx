import type { ReactNode } from 'react';
import type { ICellContentRenderer } from '../ICellContentRenderer';

/**
 * EmptyCellContentRenderer (GoF Null Object / Strategy - Infrastructure Layer)
 *
 * Renders no center content overlay on top of a cell whose fill and stroke are
 * already painted by PolygonCellShapeRenderer (e.g. Hexa Lines and Hexa Fit).
 */
export class EmptyCellContentRenderer implements ICellContentRenderer<unknown> {
  public renderContent(): ReactNode {
    return null;
  }
}

export const EMPTY_CELL_CONTENT_RENDERER = new EmptyCellContentRenderer();
