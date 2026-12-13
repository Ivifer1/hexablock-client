import type { ReactNode } from 'react';
import { Path } from 'react-native-svg';
import { buildRoundedHexPath } from './BoardViewportMath';
import type {
  CellPrimitiveStyleProps,
  ICellGeometryShapeStrategy,
} from './ICellGeometryShapeStrategy';
import type { ICellShapeRenderer } from './ICellShapeRenderer';
import {
  PolygonCellShapeRenderer,
  type PolygonCellShapeRendererOptions,
} from './PolygonCellShapeRenderer';

/**
 * HexCellShapeStrategy (GoF Concrete Strategy - Infrastructure Layer)
 *
 * Renders rounded pointy-top hexagonal SVG primitives via `buildRoundedHexPath`
 * and pairs with `PolygonCellShapeRenderer` for `GameBoardView`.
 */
export class HexCellShapeStrategy implements ICellGeometryShapeStrategy {
  public readonly shapeId = 'hex';
  private readonly shapeRenderer: ICellShapeRenderer;

  public constructor(options: PolygonCellShapeRendererOptions = {}) {
    this.shapeRenderer = new PolygonCellShapeRenderer(options);
  }

  public renderPrimitive(
    cx: number,
    cy: number,
    radius: number,
    style: CellPrimitiveStyleProps,
  ): ReactNode {
    return (
      <Path
        testID={style.testID}
        d={buildRoundedHexPath(cx, cy, radius)}
        fill={style.fill}
        fillOpacity={style.fillOpacity ?? 1}
        opacity={style.opacity ?? 1}
        stroke={style.stroke}
        strokeWidth={style.strokeWidth}
        strokeLinejoin="round"
        onPress={style.onPress}
      />
    );
  }

  public createShapeRenderer(): ICellShapeRenderer {
    return this.shapeRenderer;
  }
}
