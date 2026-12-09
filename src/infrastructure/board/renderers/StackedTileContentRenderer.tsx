import type { ReactNode } from 'react';
import { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import type { Point2D } from '../../../application/dtos/board-view.dto';
import { blendHex } from '../../theme';
import {
  STANDARD_HEX_CORNER_RADIUS_RATIO,
  buildRoundedPolygonPath,
} from '../BoardViewportMath';
import type { CellContentRenderContext, ICellContentRenderer } from '../ICellContentRenderer';

export interface StackedTileVisual {
  readonly count: number;
  /** Bottom-to-top layer fill colors. If omitted, derived from `topFill`. */
  readonly layers?: readonly string[];
  /** Primary top layer color when `layers` is not explicitly provided. */
  readonly topFill?: string;
  readonly badgeTextColor?: string;
  /** Optional explicit badge text (e.g. top-run count in Hexa Sort). Defaults to `String(count)`. */
  readonly badgeLabel?: string;
  /** Optional per-layer stroke color override. */
  readonly layerStrokeColor?: string;
}

export interface StackedTileContentRendererOptions {
  readonly maxVisibleLayers?: number;
  readonly layerOffsetRatio?: number;
  readonly cornerRadiusRatio?: number;
  readonly badgeRadiusRatio?: number;
}

const DEFAULT_MAX_VISIBLE_LAYERS = 5;
const DEFAULT_LAYER_OFFSET_RATIO = 0.085;
const DEFAULT_CORNER_RADIUS_RATIO = STANDARD_HEX_CORNER_RADIUS_RATIO;
const DEFAULT_BADGE_RADIUS_RATIO = 0.34;
const LAYER_STROKE_COLOR = 'rgba(255, 255, 255, 0.48)';
const LAYER_STROKE_WIDTH = 1.4;
const LAYER_SHADE_STEP = 0.12;

function shiftVerticesY(vertices: readonly Point2D[], deltaY: number): readonly Point2D[] {
  return vertices.map((vertex) => ({ x: vertex.x, y: vertex.y + deltaY }));
}

function resolveLayerColors(
  visual: StackedTileVisual,
  visibleCount: number,
  fallbackColor: string,
  shadeTarget: string,
): readonly string[] {
  if (visual.layers && visual.layers.length > 0) {
    return visual.layers.slice(-visibleCount);
  }

  const topColor = visual.topFill ?? fallbackColor;
  const colors: string[] = [];

  for (let index = 0; index < visibleCount; index += 1) {
    const distanceFromTop = visibleCount - 1 - index;
    const ratio = Math.min(0.42, distanceFromTop * LAYER_SHADE_STEP);
    colors.push(ratio > 0 ? blendHex(topColor, shadeTarget, ratio) : topColor);
  }

  return colors;
}

/**
 * StackedTileContentRenderer (GoF Strategy - Infrastructure Layer)
 *
 * Renders a 2D Flat vertical stack of offset polygons topped by a circular
 * count badge (matching Stitch 09c — Hexa Sort). Geometry-agnostic: projects
 * directly from `cell.vertices`.
 */
export class StackedTileContentRenderer implements ICellContentRenderer<StackedTileVisual> {
  private readonly maxVisibleLayers: number;
  private readonly layerOffsetRatio: number;
  private readonly cornerRadiusRatio: number;
  private readonly badgeRadiusRatio: number;

  public constructor(options: StackedTileContentRendererOptions = {}) {
    this.maxVisibleLayers = Math.max(1, options.maxVisibleLayers ?? DEFAULT_MAX_VISIBLE_LAYERS);
    this.layerOffsetRatio = options.layerOffsetRatio ?? DEFAULT_LAYER_OFFSET_RATIO;
    this.cornerRadiusRatio = options.cornerRadiusRatio ?? DEFAULT_CORNER_RADIUS_RATIO;
    this.badgeRadiusRatio = options.badgeRadiusRatio ?? DEFAULT_BADGE_RADIUS_RATIO;
  }

  public renderContent({
    cell,
    theme,
    accentColor,
  }: CellContentRenderContext<StackedTileVisual>): ReactNode {
    if (!cell.occupied || !cell.visual || cell.visual.count <= 0) {
      return null;
    }

    const visibleCount = Math.min(this.maxVisibleLayers, Math.max(1, Math.floor(cell.visual.count)));
    const layerStepY = cell.radius * this.layerOffsetRatio;
    const colors = resolveLayerColors(
      cell.visual,
      visibleCount,
      accentColor,
      theme.centerSurface,
    );

    const topDeltaY = -(visibleCount - 1) * layerStepY;
    const badgeCenterY = cell.center.y + topDeltaY;
    const badgeRadius = Math.max(7, cell.radius * this.badgeRadiusRatio);
    const label = cell.visual.badgeLabel ?? String(cell.visual.count);
    const fontSize = label.length >= 2 ? badgeRadius * 0.95 : badgeRadius * 1.15;
    const badgeTextColor = cell.visual.badgeTextColor ?? colors[0] ?? accentColor;
    const layerStroke = cell.visual.layerStrokeColor ?? LAYER_STROKE_COLOR;

    return (
      <G testID={`board-cell-stack-${cell.coordKey}`}>
        {colors.map((fill, index) => {
          const deltaY = -index * layerStepY;
          const shiftedVertices = shiftVerticesY(cell.vertices, deltaY);
          const d = buildRoundedPolygonPath(shiftedVertices, this.cornerRadiusRatio);
          return (
            <Path
              key={`${cell.coordKey}-layer-${index}`}
              testID={`board-cell-stack-layer-${cell.coordKey}-${index}`}
              d={d}
              fill={fill}
              stroke={layerStroke}
              strokeWidth={LAYER_STROKE_WIDTH}
              strokeLinejoin="round"
            />
          );
        })}
        <Circle
          testID={`board-cell-stack-badge-${cell.coordKey}`}
          cx={cell.center.x}
          cy={badgeCenterY}
          r={badgeRadius}
          fill={theme.surface}
          opacity={0.96}
        />
        <SvgText
          testID={`board-cell-stack-count-${cell.coordKey}`}
          x={cell.center.x}
          y={badgeCenterY + fontSize * 0.36}
          fill={badgeTextColor}
          fontSize={fontSize}
          fontWeight="800"
          textAnchor="middle"
        >
          {label}
        </SvgText>
      </G>
    );
  }
}
