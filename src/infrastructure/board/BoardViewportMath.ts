import type { BoardBounds, Point2D } from '../../application/dtos/board-view.dto';

export interface BoardViewportMetrics {
  readonly viewBox: string;
  readonly viewBoxMinX: number;
  readonly viewBoxMinY: number;
  readonly viewBoxWidth: number;
  readonly viewBoxHeight: number;
  readonly scale: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

const DEFAULT_PADDING_RATIO = 0.06;

/**
 * Computes a centered, aspect-preserving SVG viewBox and screen <-> board
 * linear transform for any BoardBounds (regular hex radius 2/4, arbitrary Fit
 * shapes, or triangular/square grids).
 */
export function computeBoardViewport(
  bounds: BoardBounds,
  viewportWidth: number,
  viewportHeight: number,
  paddingRatio: number = DEFAULT_PADDING_RATIO,
): BoardViewportMetrics {
  const safeViewportWidth = Math.max(1, viewportWidth);
  const safeViewportHeight = Math.max(1, viewportHeight);
  const safeBoundsWidth = Math.max(1, bounds.width);
  const safeBoundsHeight = Math.max(1, bounds.height);

  const padding = Math.max(safeBoundsWidth, safeBoundsHeight) * Math.max(0, paddingRatio);
  const paddedMinX = bounds.minX - padding;
  const paddedMinY = bounds.minY - padding;
  const paddedWidth = safeBoundsWidth + padding * 2;
  const paddedHeight = safeBoundsHeight + padding * 2;

  const scale = Math.min(safeViewportWidth / paddedWidth, safeViewportHeight / paddedHeight);
  const renderedWidth = paddedWidth * scale;
  const renderedHeight = paddedHeight * scale;
  const offsetX = (safeViewportWidth - renderedWidth) / 2;
  const offsetY = (safeViewportHeight - renderedHeight) / 2;

  return Object.freeze({
    viewBox: `${paddedMinX} ${paddedMinY} ${paddedWidth} ${paddedHeight}`,
    viewBoxMinX: paddedMinX,
    viewBoxMinY: paddedMinY,
    viewBoxWidth: paddedWidth,
    viewBoxHeight: paddedHeight,
    scale,
    offsetX,
    offsetY,
  });
}

/**
 * Converts a touch/pointer coordinate in the SVG container's local screen space
 * back into logical 2D board space for geometry-agnostic hit-testing.
 */
export function screenPointToBoardPoint(
  screenPoint: Point2D,
  viewport: BoardViewportMetrics,
): Point2D {
  return Object.freeze({
    x: viewport.viewBoxMinX + (screenPoint.x - viewport.offsetX) / viewport.scale,
    y: viewport.viewBoxMinY + (screenPoint.y - viewport.offsetY) / viewport.scale,
  });
}

/**
 * Converts a point in logical 2D board space into local container screen space.
 */
export function boardPointToScreenPoint(
  boardPoint: Point2D,
  viewport: BoardViewportMetrics,
): Point2D {
  return Object.freeze({
    x: viewport.offsetX + (boardPoint.x - viewport.viewBoxMinX) * viewport.scale,
    y: viewport.offsetY + (boardPoint.y - viewport.viewBoxMinY) * viewport.scale,
  });
}

/**
 * Formats generic polygon vertices as an SVG `points` attribute string.
 */
export function formatPolygonPoints(vertices: readonly Point2D[]): string {
  return vertices.map((v) => `${v.x.toFixed(2)},${v.y.toFixed(2)}`).join(' ');
}

export const STANDARD_HEX_CORNER_RADIUS_RATIO = 0.12;

/**
 * Generates the 6 vertices of a pointy-top regular hexagon centered at (cx, cy).
 */
export function buildPointyHexVertices(
  cx: number,
  cy: number,
  radius: number,
): readonly Point2D[] {
  const vertices: Point2D[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = ((-90 + 60 * i) * Math.PI) / 180;
    vertices.push({
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle),
    });
  }
  return vertices;
}

/**
 * Builds a closed SVG path `d` string for ANY polygon (hexagons, triangles,
 * squares, etc.) with smooth quadratic Bezier rounded corners.
 */
export function buildRoundedPolygonPath(
  vertices: readonly Point2D[],
  cornerRadiusRatio: number = STANDARD_HEX_CORNER_RADIUS_RATIO,
): string {
  const count = vertices.length;
  if (count < 3) {
    return '';
  }

  const clampedRatio = Math.max(0, Math.min(0.45, cornerRadiusRatio));
  if (clampedRatio === 0) {
    const [first, ...rest] = vertices;
    const segments = rest.map((v) => `L ${v.x.toFixed(2)} ${v.y.toFixed(2)}`).join(' ');
    return `M ${first.x.toFixed(2)} ${first.y.toFixed(2)} ${segments} Z`;
  }

  const commands: string[] = [];

  for (let i = 0; i < count; i++) {
    const prev = vertices[(i - 1 + count) % count];
    const curr = vertices[i];
    const next = vertices[(i + 1) % count];

    const startX = curr.x + (prev.x - curr.x) * clampedRatio;
    const startY = curr.y + (prev.y - curr.y) * clampedRatio;
    const endX = curr.x + (next.x - curr.x) * clampedRatio;
    const endY = curr.y + (next.y - curr.y) * clampedRatio;

    if (i === 0) {
      commands.push(`M ${startX.toFixed(2)} ${startY.toFixed(2)}`);
    } else {
      commands.push(`L ${startX.toFixed(2)} ${startY.toFixed(2)}`);
    }
    commands.push(
      `Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${endX.toFixed(2)} ${endY.toFixed(2)}`,
    );
  }

  commands.push('Z');
  return commands.join(' ');
}

/**
 * Builds the canonical rounded pointy-top hexagon SVG path centered at (cx, cy).
 * Single source of truth for all hexagons across boards, trays, menus, previews, and icons.
 */
export function buildRoundedHexPath(
  cx: number,
  cy: number,
  radius: number,
  cornerRadiusRatio: number = STANDARD_HEX_CORNER_RADIUS_RATIO,
): string {
  return buildRoundedPolygonPath(buildPointyHexVertices(cx, cy, radius), cornerRadiusRatio);
}
