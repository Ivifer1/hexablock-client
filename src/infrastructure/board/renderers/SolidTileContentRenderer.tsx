import type { ReactNode } from 'react';
import { Circle } from 'react-native-svg';
import type { CellContentRenderContext, ICellContentRenderer } from '../ICellContentRenderer';
import type { CellVisualSurface } from '../PolygonCellShapeRenderer';

export interface SolidTileVisual extends CellVisualSurface {
  readonly dotColor?: string;
  readonly dotOpacity?: number;
  readonly dotRadiusRatio?: number;
}

export interface SolidTileContentRendererOptions {
  readonly defaultDotRadiusRatio?: number;
  readonly defaultDotOpacity?: number;
}

const DEFAULT_DOT_RADIUS_RATIO = 0.16;
const DEFAULT_DOT_OPACITY = 0.85;

/**
 * SolidTileContentRenderer (GoF Strategy - Infrastructure Layer)
 *
 * Renders a crisp 2D Flat center pip inside an occupied solid-color polygon
 * (e.g. placed tiles in Hexa Lines from Stitch 09a). The polygon fill/stroke
 * itself is painted by PolygonCellShapeRenderer via CellVisualSurface.
 */
export class SolidTileContentRenderer implements ICellContentRenderer<SolidTileVisual> {
  private readonly defaultDotRadiusRatio: number;
  private readonly defaultDotOpacity: number;

  public constructor(options: SolidTileContentRendererOptions = {}) {
    this.defaultDotRadiusRatio = options.defaultDotRadiusRatio ?? DEFAULT_DOT_RADIUS_RATIO;
    this.defaultDotOpacity = options.defaultDotOpacity ?? DEFAULT_DOT_OPACITY;
  }

  public renderContent({
    cell,
    theme,
  }: CellContentRenderContext<SolidTileVisual>): ReactNode {
    if (!cell.occupied) {
      return null;
    }

    const dotRadiusRatio = cell.visual?.dotRadiusRatio ?? this.defaultDotRadiusRatio;
    const dotOpacity = cell.visual?.dotOpacity ?? this.defaultDotOpacity;
    const dotColor = cell.visual?.dotColor ?? theme.primaryFg;

    return (
      <Circle
        testID={`board-cell-solid-dot-${cell.coordKey}`}
        cx={cell.center.x}
        cy={cell.center.y}
        r={Math.max(2, cell.radius * dotRadiusRatio)}
        fill={dotColor}
        opacity={dotOpacity}
      />
    );
  }
}
