import type { ReactNode } from 'react';
import { Circle, Path, Polygon } from 'react-native-svg';
import { BORDER_WIDTH, TINT_RATIO, blendHex } from '../theme';
import {
  STANDARD_HEX_CORNER_RADIUS_RATIO,
  buildRoundedPolygonPath,
  formatPolygonPoints,
} from './BoardViewportMath';
import type { CellShapeRenderContext, ICellShapeRenderer } from './ICellShapeRenderer';

export interface CellSurfaceStyle {
  readonly fill: string;
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly opacity?: number;
}

/**
 * Optional structural contract that any variant's `cell.visual` DTO may carry
 * to supply per-cell 2D flat fill/stroke colors without coupling the renderer
 * to concrete game modes.
 */
export interface CellVisualSurface {
  readonly fill?: string;
  readonly stroke?: string;
  readonly strokeWidth?: number;
  readonly opacity?: number;
}

export type CellSurfaceStyleResolver = (context: CellShapeRenderContext) => CellSurfaceStyle;

export interface PolygonCellShapeRendererOptions {
  readonly cornerRadiusRatio?: number;
  readonly showEmptyCenterDot?: boolean;
  readonly emptyDotRadiusRatio?: number;
  readonly cellStyleResolver?: CellSurfaceStyleResolver;
  readonly stateStyleOverrides?: Readonly<Record<string, CellSurfaceStyleResolver>>;
  readonly highlightStyleOverrides?: Readonly<Record<string, CellSurfaceStyleResolver>>;
}

const DEFAULT_CORNER_RADIUS_RATIO = STANDARD_HEX_CORNER_RADIUS_RATIO;
const DEFAULT_EMPTY_DOT_RADIUS_RATIO = 0.1;
const EMPTY_DOT_OPACITY = 0.65;
const HEX_FLAT_STROKE_WIDTH = 1.5;
const BLOCKED_OPACITY = 0.55;

function extractVisualSurface(visual: unknown): CellVisualSurface | undefined {
  if (typeof visual !== 'object' || visual === null) {
    return undefined;
  }

  const candidate = visual as Record<string, unknown>;
  const fill = typeof candidate.fill === 'string' ? candidate.fill : undefined;
  const stroke = typeof candidate.stroke === 'string' ? candidate.stroke : undefined;
  const strokeWidth =
    typeof candidate.strokeWidth === 'number' && Number.isFinite(candidate.strokeWidth)
      ? candidate.strokeWidth
      : undefined;
  const opacity =
    typeof candidate.opacity === 'number' && Number.isFinite(candidate.opacity)
      ? candidate.opacity
      : undefined;

  if (
    fill === undefined &&
    stroke === undefined &&
    strokeWidth === undefined &&
    opacity === undefined
  ) {
    return undefined;
  }

  return { fill, stroke, strokeWidth, opacity };
}

const DEFAULT_STATE_STYLES: Readonly<Record<string, CellSurfaceStyleResolver>> = {
  empty: ({ theme }) => ({
    fill: theme.surfaceSubdued,
    stroke: theme.borderDefault,
    strokeWidth: HEX_FLAT_STROKE_WIDTH,
  }),
  occupied: ({ theme, accentColor }) => ({
    fill: blendHex(theme.surface, accentColor, TINT_RATIO.soft),
    stroke: blendHex(theme.borderStrong, accentColor, TINT_RATIO.medium),
    strokeWidth: HEX_FLAT_STROKE_WIDTH,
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
  'line-glow': ({ cell, theme, accentColor }) => {
    const visualSurface = extractVisualSurface(cell.visual);
    return {
      fill: visualSurface?.fill ?? blendHex(theme.surface, accentColor, TINT_RATIO.strong),
      stroke: accentColor,
      strokeWidth: BORDER_WIDTH.thick,
    };
  },
};

/**
 * PolygonCellShapeRenderer (GoF Strategy - Infrastructure Layer)
 *
 * Geometry-agnostic 2D Flat SVG cell contour renderer aligned with the Stitch
 * HexaBlock visual language. Works identically for hexagons, triangles,
 * squares, or any polygon described by `cell.vertices`.
 */
export class PolygonCellShapeRenderer implements ICellShapeRenderer {
  private readonly cornerRadiusRatio: number;
  private readonly showEmptyCenterDot: boolean;
  private readonly emptyDotRadiusRatio: number;
  private readonly cellStyleResolver?: CellSurfaceStyleResolver;
  private readonly stateStyles: Readonly<Record<string, CellSurfaceStyleResolver>>;
  private readonly highlightStyles: Readonly<Record<string, CellSurfaceStyleResolver>>;

  public constructor(options: PolygonCellShapeRendererOptions = {}) {
    this.cornerRadiusRatio = options.cornerRadiusRatio ?? DEFAULT_CORNER_RADIUS_RATIO;
    this.showEmptyCenterDot = options.showEmptyCenterDot ?? false;
    this.emptyDotRadiusRatio = options.emptyDotRadiusRatio ?? DEFAULT_EMPTY_DOT_RADIUS_RATIO;
    this.cellStyleResolver = options.cellStyleResolver;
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
    const { cell, theme } = context;
    const surfaceStyle = this.resolveSurfaceStyle(context);

    const shapeNode =
      this.cornerRadiusRatio > 0 ? (
        <Path
          testID={`board-cell-shape-${cell.coordKey}`}
          d={buildRoundedPolygonPath(cell.vertices, this.cornerRadiusRatio)}
          fill={surfaceStyle.fill}
          stroke={surfaceStyle.stroke}
          strokeWidth={surfaceStyle.strokeWidth}
          strokeLinejoin="round"
          opacity={surfaceStyle.opacity ?? 1}
        />
      ) : (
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

  private resolveSurfaceStyle(context: CellShapeRenderContext): CellSurfaceStyle {
    const { cell } = context;
    if (cell.highlight !== 'none') {
      const highlightResolver = this.highlightStyles[cell.highlight];
      if (highlightResolver) {
        return highlightResolver(context);
      }
    }

    if (this.cellStyleResolver) {
      return this.cellStyleResolver(context);
    }

    const stateResolver = this.stateStyles[cell.cellState] ?? DEFAULT_STATE_STYLES.empty;
    const baseStyle = stateResolver(context);
    const visualSurface = extractVisualSurface(cell.visual);

    if (!visualSurface) {
      return baseStyle;
    }

    return {
      fill: visualSurface.fill ?? baseStyle.fill,
      stroke: visualSurface.stroke ?? baseStyle.stroke,
      strokeWidth: visualSurface.strokeWidth ?? baseStyle.strokeWidth,
      opacity: visualSurface.opacity ?? baseStyle.opacity,
    };
  }
}
