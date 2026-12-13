import type { ReactNode } from 'react';
import { Circle } from 'react-native-svg';
import type { CellShapeRenderContext, ICellShapeRenderer } from './ICellShapeRenderer';
import {
  PolygonCellShapeRenderer,
  type CellSurfaceStyleResolver,
} from './PolygonCellShapeRenderer';

export interface CircleCellShapeRendererOptions {
  readonly radiusScale?: number;
  readonly showEmptyCenterDot?: boolean;
  readonly emptyDotRadiusRatio?: number;
  readonly cellStyleResolver?: CellSurfaceStyleResolver;
  readonly stateStyleOverrides?: Readonly<Record<string, CellSurfaceStyleResolver>>;
  readonly highlightStyleOverrides?: Readonly<Record<string, CellSurfaceStyleResolver>>;
}

export const DEFAULT_CIRCLE_RADIUS_SCALE = 0.86;
const DEFAULT_EMPTY_DOT_RADIUS_RATIO = 0.1;
const EMPTY_DOT_OPACITY = 0.65;

/**
 * CircleCellShapeRenderer (GoF Concrete Strategy - Infrastructure Layer)
 *
 * Renders circular 2D Flat SVG board cells (`r = cell.radius * radiusScale`)
 * while reusing the canonical surface, highlight, and empty-dot styling rules.
 */
export class CircleCellShapeRenderer implements ICellShapeRenderer {
  private readonly radiusScale: number;
  private readonly showEmptyCenterDot: boolean;
  private readonly emptyDotRadiusRatio: number;
  private readonly styleDelegate: PolygonCellShapeRenderer;

  public constructor(options: CircleCellShapeRendererOptions = {}) {
    this.radiusScale = options.radiusScale ?? DEFAULT_CIRCLE_RADIUS_SCALE;
    this.showEmptyCenterDot = options.showEmptyCenterDot ?? false;
    this.emptyDotRadiusRatio = options.emptyDotRadiusRatio ?? DEFAULT_EMPTY_DOT_RADIUS_RATIO;
    this.styleDelegate = new PolygonCellShapeRenderer({
      cellStyleResolver: options.cellStyleResolver,
      stateStyleOverrides: options.stateStyleOverrides,
      highlightStyleOverrides: options.highlightStyleOverrides,
    });
  }

  public renderShape(context: CellShapeRenderContext): ReactNode {
    const { cell, theme } = context;
    const surfaceStyle = this.styleDelegate.resolveSurfaceStyle(context);

    const shapeNode = (
      <Circle
        testID={`board-cell-shape-${cell.coordKey}`}
        cx={cell.center.x}
        cy={cell.center.y}
        r={cell.radius * this.radiusScale}
        fill={surfaceStyle.fill}
        stroke={surfaceStyle.stroke}
        strokeWidth={surfaceStyle.strokeWidth}
        opacity={surfaceStyle.opacity ?? 1}
      />
    );

    if (!this.showEmptyCenterDot || cell.cellState !== 'empty' || cell.occupied) {
      return shapeNode;
    }

    return (
      <>
        {shapeNode}
        <Circle
          testID={`board-cell-empty-dot-${cell.coordKey}`}
          cx={cell.center.x}
          cy={cell.center.y}
          r={Math.max(1.5, cell.radius * this.emptyDotRadiusRatio)}
          fill={theme.borderStrong}
          opacity={EMPTY_DOT_OPACITY}
        />
      </>
    );
  }
}
