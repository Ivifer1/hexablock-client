import type { ReactNode } from 'react';
import { Circle } from 'react-native-svg';
import {
  CircleCellShapeRenderer,
  DEFAULT_CIRCLE_RADIUS_SCALE,
  type CircleCellShapeRendererOptions,
} from './CircleCellShapeRenderer';
import type {
  CellPrimitiveStyleProps,
  ICellGeometryShapeStrategy,
} from './ICellGeometryShapeStrategy';
import type { ICellShapeRenderer } from './ICellShapeRenderer';

/**
 * CircleCellShapeStrategy (GoF Concrete Strategy - Infrastructure Layer)
 *
 * Renders circular SVG primitives (`r = radius * radiusScale`) and pairs with
 * `CircleCellShapeRenderer` so switching all 5 games from hexagons to circles
 * requires changing only 1 line in `CompositionRoot`.
 */
export class CircleCellShapeStrategy implements ICellGeometryShapeStrategy {
  public readonly shapeId = 'circle';
  private readonly radiusScale: number;
  private readonly shapeRenderer: ICellShapeRenderer;

  public constructor(options: CircleCellShapeRendererOptions = {}) {
    this.radiusScale = options.radiusScale ?? DEFAULT_CIRCLE_RADIUS_SCALE;
    this.shapeRenderer = new CircleCellShapeRenderer(options);
  }

  public renderPrimitive(
    cx: number,
    cy: number,
    radius: number,
    style: CellPrimitiveStyleProps,
  ): ReactNode {
    return (
      <Circle
        testID={style.testID}
        cx={cx}
        cy={cy}
        r={radius * this.radiusScale}
        fill={style.fill}
        fillOpacity={style.fillOpacity ?? 1}
        opacity={style.opacity ?? 1}
        stroke={style.stroke}
        strokeWidth={style.strokeWidth}
        onPress={style.onPress}
      />
    );
  }

  public createShapeRenderer(): ICellShapeRenderer {
    return this.shapeRenderer;
  }
}
