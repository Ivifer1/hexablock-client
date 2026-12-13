import type { ReactNode } from 'react';
import type { ICellShapeRenderer } from './ICellShapeRenderer';

export interface CellPrimitiveStyleProps {
  readonly fill: string;
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly fillOpacity?: number;
  readonly opacity?: number;
  readonly testID?: string;
  readonly onPress?: () => void;
}

/**
 * ICellGeometryShapeStrategy (GoF Strategy - Infrastructure Layer)
 *
 * Single abstraction for rendering the geometric SVG contour of a board cell
 * across all game variants, trays, previews, overlays, and minimaps.
 */
export interface ICellGeometryShapeStrategy {
  readonly shapeId: string;
  renderPrimitive(
    cx: number,
    cy: number,
    radius: number,
    style: CellPrimitiveStyleProps,
  ): ReactNode;
  createShapeRenderer(): ICellShapeRenderer;
}
