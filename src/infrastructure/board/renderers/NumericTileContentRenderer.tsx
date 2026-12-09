import type { ReactNode } from 'react';
import { Text as SvgText } from 'react-native-svg';
import type { CellContentRenderContext, ICellContentRenderer } from '../ICellContentRenderer';
import type { CellVisualSurface } from '../PolygonCellShapeRenderer';

export interface NumericTileVisual extends CellVisualSurface {
  readonly value: number;
  readonly textColor?: string;
}

export interface NumericTilePaletteEntry {
  readonly fill: string;
  readonly stroke: string;
  readonly textColor?: string;
}

/**
 * 2D Flat power-of-2 color scale matching Stitch 09d (Hexa Merge).
 * Can be reused by ICellVisualMapper implementations to enrich NumericTileVisual
 * with fill/stroke colors for PolygonCellShapeRenderer.
 */
export const NUMERIC_TILE_PALETTE: Readonly<Record<number, NumericTilePaletteEntry>> = {
  2: { fill: '#64748B', stroke: '#475569' },
  4: { fill: '#0284C7', stroke: '#0369A1' },
  8: { fill: '#059669', stroke: '#047857' },
  16: { fill: '#0D9488', stroke: '#0F766E' },
  32: { fill: '#EA580C', stroke: '#C2410C' },
  64: { fill: '#E11D48', stroke: '#BE123C' },
  128: { fill: '#D97706', stroke: '#B45309' },
  256: { fill: '#C026D3', stroke: '#A21CAF' },
  512: { fill: '#EAB308', stroke: '#CA8A04' },
  1024: { fill: '#7C3AED', stroke: '#6D28D9' },
  2048: { fill: '#0891B2', stroke: '#0E7490' },
};

const FALLBACK_HIGH_VALUE_ENTRY: NumericTilePaletteEntry = {
  fill: '#1E2229',
  stroke: '#0F172A',
};

export function resolveNumericTilePalette(value: number): NumericTilePaletteEntry {
  return NUMERIC_TILE_PALETTE[value] ?? FALLBACK_HIGH_VALUE_ENTRY;
}

export function createNumericTileVisual(value: number): NumericTileVisual {
  const palette = resolveNumericTilePalette(value);
  return Object.freeze({
    value,
    fill: palette.fill,
    stroke: palette.stroke,
    textColor: palette.textColor,
  });
}

function computeFontSize(radius: number, label: string): number {
  const length = label.length;
  if (length <= 1) {
    return Math.max(10, radius * 0.68);
  }
  if (length === 2) {
    return Math.max(9, radius * 0.58);
  }
  if (length === 3) {
    return Math.max(8, radius * 0.48);
  }
  return Math.max(7, radius * 0.4);
}

/**
 * NumericTileContentRenderer (GoF Strategy - Infrastructure Layer)
 *
 * Renders a centered bold numeric label inside an occupied polygon cell,
 * automatically scaling typography by digit length (e.g. 2 through 2048+
 * in Stitch 09d).
 */
export class NumericTileContentRenderer implements ICellContentRenderer<NumericTileVisual> {
  public renderContent({
    cell,
    theme,
  }: CellContentRenderContext<NumericTileVisual>): ReactNode {
    if (!cell.occupied || !cell.visual || !Number.isFinite(cell.visual.value)) {
      return null;
    }

    const label = String(cell.visual.value);
    const fontSize = computeFontSize(cell.radius, label);
    const fill = cell.visual.textColor ?? theme.primaryFg;

    return (
      <SvgText
        testID={`board-cell-numeric-${cell.coordKey}`}
        x={cell.center.x}
        y={cell.center.y + fontSize * 0.35}
        fill={fill}
        fontSize={fontSize}
        fontWeight="800"
        textAnchor="middle"
      >
        {label}
      </SvgText>
    );
  }
}
