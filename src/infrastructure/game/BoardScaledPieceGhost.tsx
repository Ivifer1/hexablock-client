import Svg from 'react-native-svg';
import type { Theme } from '../theme';
import { HexFilledTileSvg, axialToPixel } from './HexTileSvg';

export interface GhostPieceCell {
  readonly q: number;
  readonly r: number;
}

export interface BoardGhostMetrics {
  readonly width: number;
  readonly height: number;
  readonly halfWidth: number;
  readonly halfHeight: number;
  readonly centroidX: number;
  readonly centroidY: number;
}

/**
 * Computes exact bounding-box dimensions and centroid for rendering a dragged
 * multi-hex piece at 1:1 board hex scale so its center aligns pixel-for-pixel
 * with the board placement preview shadow.
 */
export function computeBoardGhostMetrics(
  cells: readonly GhostPieceCell[],
  hexSizePx: number,
  drawRadiusPx: number,
): BoardGhostMetrics {
  if (cells.length === 0) {
    const fallback = Math.max(48, drawRadiusPx * 2.4);
    return {
      width: fallback,
      height: fallback,
      halfWidth: fallback / 2,
      halfHeight: fallback / 2,
      centroidX: 0,
      centroidY: 0,
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const cell of cells) {
    const { x, y } = axialToPixel(cell.q, cell.r, hexSizePx);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const padding = drawRadiusPx * 1.2;
  const width = maxX - minX + padding * 2;
  const height = maxY - minY + padding * 2;
  return {
    width,
    height,
    halfWidth: width / 2,
    halfHeight: height / 2,
    centroidX: (minX + maxX) / 2,
    centroidY: (minY + maxY) / 2,
  };
}

export interface BoardScaledPieceGhostSvgProps {
  readonly pieceId: string;
  readonly cells: readonly GhostPieceCell[];
  readonly colorKey: string;
  readonly cellColors?: readonly string[];
  readonly hexSizePx: number;
  readonly drawRadiusPx: number;
  readonly metrics: BoardGhostMetrics;
  readonly theme: Theme;
  readonly isDark: boolean;
}

/**
 * Shared 1:1 board-scaled floating piece SVG for drag-and-drop across multi-hex
 * variants (Hexa Lines, Hexa Fit).
 */
export function BoardScaledPieceGhostSvg({
  pieceId,
  cells,
  colorKey,
  cellColors,
  hexSizePx,
  drawRadiusPx,
  metrics,
  theme,
  isDark,
}: BoardScaledPieceGhostSvgProps) {
  return (
    <Svg
      width={metrics.width}
      height={metrics.height}
      viewBox={`0 0 ${metrics.width} ${metrics.height}`}
    >
      {cells.map((cell, index) => {
        const { x, y } = axialToPixel(cell.q, cell.r, hexSizePx);
        return (
          <HexFilledTileSvg
            key={`${pieceId}-${index}`}
            cx={x - metrics.centroidX + metrics.halfWidth}
            cy={y - metrics.centroidY + metrics.halfHeight}
            radius={drawRadiusPx}
            colorKey={colorKey}
            fillOverride={cellColors?.[index]}
            theme={theme}
            isDark={isDark}
          />
        );
      })}
    </Svg>
  );
}
