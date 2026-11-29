import type { ReactNode } from 'react';
import { Path, Polygon } from 'react-native-svg';
import { BORDER_WIDTH, TINT_RATIO, blendHex } from '../theme';
import { buildRoundedPolygonPath, formatPolygonPoints } from './BoardViewportMath';
import type { CellShapeRenderContext, ICellShapeRenderer } from './ICellShapeRenderer';

export interface CellSurfaceStyle {
  readonly fill: string;
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly opacity?: number;
}

export type CellSurfaceStyleResolver = (context: CellShapeRenderContext) => CellSurfaceStyle;

export interface PolygonCellShapeRendererOptions {
  readonly cornerRadiusRatio?: number;
  readonly stateStyleOverrides?: Readonly<Record<string, CellSurfaceStyleResolver>>;
  readonly highlightStyleOverrides?: Readonly<Record<string, CellSurfaceStyleResolver>>;
}

const DEFAULT_CORNER_RADIUS_RATIO = 0.14;
const BLOCKED_OPACITY = 0.55;

const DEFAULT_STATE_STYLES: Readonly<Record<string, CellSurfaceStyleResolver>> = {
  empty: ({ theme }) => ({
    fill: theme.surfaceSubdued,
    stroke: theme.borderDefault,
    strokeWidth: BORDER_WIDTH.thin,
  }),
  occupied: ({ theme, accentColor }) => ({
    fill: blendHex(theme.surface, accentColor, TINT_RATIO.soft),
    stroke: blendHex(theme.borderStrong, accentColor, TINT_RATIO.medium),
    strokeWidth: BORDER_WIDTH.thin,
  }),
  blocked: ({ theme }) => ({
    fill: theme.borderDefault,
    stroke: theme.borderStrong,
    strokeWidth: BORDER_WIDTH.thin,
    opacity: BLOCKED_OPACITY,
  }),
};

const DEFAULT_HIGHLIGHT_STYLES: Readonly<Record<string, CellSurfaceStyleResolver>> = {
  selected: ({ theme, accentColor }) => ({
    fill: blendHex(theme.surface, accentColor, TINT_RATIO.medium),
    stroke: accentColor,
    strokeWidth: BORDER_WIDTH.thick,
  }),
  'preview-valid': ({ theme }) => ({
    fill: blendHex(theme.surface, theme.success, TINT_RATIO.medium),
    stroke: theme.success,
    strokeWidth: BORDER_WIDTH.thick,
  }),
  'preview-invalid': ({ theme }) => ({
    fill: blendHex(theme.surface, theme.danger, TINT_RATIO.medium),
    stroke: theme.danger,
    strokeWidth: BORDER_WIDTH.thick,
  }),
  highlighted: ({ theme, accentColor }) => ({
    fill: blendHex(theme.surface, accentColor, TINT_RATIO.strong),
    stroke: accentColor,
    strokeWidth: BORDER_WIDTH.thick,
  }),
};

/**
 * PolygonCellShapeRenderer (GoF Strategy - Infrastructure Layer)
 *
 * Geometry-agnostic SVG cell contour renderer. Works identically for hexagons,
 * triangles, squares, or any convex/concave polygon described by `cell.vertices`.
 */
export class PolygonCellShapeRenderer implements ICellShapeRenderer {
  private readonly cornerRadiusRatio: number;
  private readonly stateStyles: Readonly<Record<string, CellSurfaceStyleResolver>>;
  private readonly highlightStyles: Readonly<Record<string, CellSurfaceStyleResolver>>;

  public constructor(options: PolygonCellShapeRendererOptions = {}) {
    this.cornerRadiusRatio = options.cornerRadiusRatio ?? DEFAULT_CORNER_RADIUS_RATIO;
    this.stateStyles = {
      ...DEFAULT_STATE_STYLES,
      ...options.stateStyleOverrides,
    };
    this.highlightStyles = {
      ...DEFAULT_HIGHLIGHT_STYLES,
      ...options.highlightStyleOverrides,
    };
  }

  public renderShape(context: CellShapeRenderContext): ReactNode {
    const { cell } = context;
    const surfaceStyle = this.resolveSurfaceStyle(context);

    if (this.cornerRadiusRatio > 0) {
      const d = buildRoundedPolygonPath(cell.vertices, this.cornerRadiusRatio);
      return (
        <Path
          testID={`board-cell-shape-${cell.coordKey}`}
          d={d}
          fill={surfaceStyle.fill}
          stroke={surfaceStyle.stroke}
          strokeWidth={surfaceStyle.strokeWidth}
          strokeLinejoin="round"
          opacity={surfaceStyle.opacity ?? 1}
        />
      );
    }

    return (
      <Polygon
        testID={`board-cell-shape-${cell.coordKey}`}
        points={formatPolygonPoints(cell.vertices)}
        fill={surfaceStyle.fill}
        stroke={surfaceStyle.stroke}
        strokeWidth={surfaceStyle.strokeWidth}
        strokeLinejoin="round"
        opacity={surfaceStyle.opacity ?? 1}
      />
    );
  }

  private resolveSurfaceStyle(context: CellShapeRenderContext): CellSurfaceStyle {
    const { cell } = context;
    if (cell.highlight !== 'none') {
      const highlightResolver = this.highlightStyles[cell.highlight];
      if (highlightResolver) {
        return highlightResolver(context);
      }
    }

    const stateResolver = this.stateStyles[cell.cellState] ?? DEFAULT_STATE_STYLES.empty;
    return stateResolver(context);
  }
}
