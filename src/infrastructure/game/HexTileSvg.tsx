import { G, Path, Text as SvgText } from 'react-native-svg';
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { resolveEmptyHexStyle, resolveFilledHexStyle } from '../board/HexCellStyle';
import { MODE_PALETTE, type Theme } from '../theme';

/**
 * Standardized game-tile color palette shared across all HexaBlock variants
 * (Hexa Lines, Hexa Sort, Hexa Fit, Hexa Merge). Uses rich, balanced tones
 * rather than neon UI accent colors so tiles remain comfortable and high-contrast
 * with white overlays in both Light and Dark modes.
 */
export const CELL_COLOR_PALETTE: Readonly<Record<string, string>> = {
  cyan: MODE_PALETTE.cyan,
  amber: MODE_PALETTE.amber,
  emerald: MODE_PALETTE.emerald,
  violet: MODE_PALETTE.violet,
  rose: '#BE123C',
  blue: '#2563EB',
};

/**
 * Calm tonal teal palette for Hexa Lines, where color has no matching rule
 * and contrast is reserved for the luminous gold line-clear highlight.
 */
export const LINES_TEAL_MOSAIC_SHADES: readonly string[] = [
  '#0891B2',
  '#0E7490',
  '#0D9488',
];

export const LINES_CLEAR_GOLD_FILL = '#F59E0B';
export const LINES_CLEAR_GOLD_STROKE = '#FDE68A';

export function resolvePieceColor(colorKey: string, theme: Theme): string {
  if (Object.prototype.hasOwnProperty.call(CELL_COLOR_PALETTE, colorKey)) {
    return CELL_COLOR_PALETTE[colorKey];
  }
  if (Object.prototype.hasOwnProperty.call(theme.modeAccents, colorKey)) {
    return theme.modeAccents[colorKey];
  }
  return theme.primary;
}

export function pickRandomLinesTealShade(): string {
  return LINES_TEAL_MOSAIC_SHADES[
    Math.floor(Math.random() * LINES_TEAL_MOSAIC_SHADES.length)
  ];
}

export function resolveLinesPieceColor(_colorKey: string, _theme: Theme): string {
  return LINES_TEAL_MOSAIC_SHADES[0];
}

export function resolvePieceBorderColor(fillHex: string, isDark: boolean): string {
  return resolveFilledHexStyle(fillHex, isDark).stroke;
}

const SQRT3 = Math.sqrt(3);

export function axialToPixel(q: number, r: number, size: number): { x: number; y: number } {
  return {
    x: size * SQRT3 * (q + r / 2),
    y: size * 1.5 * r,
  };
}

export function pixelToAxial(x: number, y: number, size: number): { q: number; r: number } {
  const fq = ((SQRT3 / 3) * x - (1 / 3) * y) / size;
  const fr = ((2 / 3) * y) / size;
  const fs = -fq - fr;

  let rq = Math.round(fq);
  let rr = Math.round(fr);
  const rs = Math.round(fs);

  const qDiff = Math.abs(rq - fq);
  const rDiff = Math.abs(rr - fr);
  const sDiff = Math.abs(rs - fs);

  if (qDiff > rDiff && qDiff > sDiff) {
    rq = -rr - rs;
  } else if (rDiff > sDiff) {
    rr = -rq - rs;
  }

  return { q: rq === 0 ? 0 : rq, r: rr === 0 ? 0 : rr };
}

export function hexPolygonPoints(cx: number, cy: number, radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = ((60 * i - 30) * Math.PI) / 180;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export interface HexEmptyCellSvgProps {
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly onPress?: () => void;
}

/**
 * Decoupled visual primitive for an empty hexagonal board slot.
 * Shared across all hex-grid variants (Hexa Lines, Hexa Sort, etc.).
 */
export function HexEmptyCellSvg({
  cx,
  cy,
  radius,
  theme,
  isDark,
  onPress,
}: HexEmptyCellSvgProps) {
  const surface = resolveEmptyHexStyle(theme, isDark);
  return (
    <Path
      d={buildRoundedHexPath(cx, cy, radius)}
      fill={surface.fill}
      stroke={surface.stroke}
      strokeWidth={surface.strokeWidth}
      strokeLinejoin="round"
      onPress={onPress}
    />
  );
}

export interface HexFilledTileSvgProps {
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly colorKey: string;
  readonly fillOverride?: string;
  readonly fillOpacity?: number;
  readonly strokeOverride?: string;
  readonly strokeWidthOverride?: number;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly isFlashing?: boolean;
  readonly onPress?: () => void;
}

/**
 * Decoupled visual primitive for a single coloured hexagonal tile.
 * Owns the canonical fill, border darkening, stroke width, and clear-flash style.
 */
export function HexFilledTileSvg({
  cx,
  cy,
  radius,
  colorKey,
  fillOverride,
  fillOpacity,
  strokeOverride,
  strokeWidthOverride,
  theme,
  isDark,
  isFlashing = false,
  onPress,
}: HexFilledTileSvgProps) {
  const baseFill = fillOverride ?? resolvePieceColor(colorKey, theme);
  const fill = isFlashing ? LINES_CLEAR_GOLD_FILL : baseFill;
  const surface = resolveFilledHexStyle(fill, isDark);
  const stroke = strokeOverride ?? (isFlashing ? LINES_CLEAR_GOLD_STROKE : surface.stroke);
  const strokeWidth = strokeWidthOverride ?? (isFlashing ? 2.4 : surface.strokeWidth);

  return (
    <Path
      d={buildRoundedHexPath(cx, cy, radius)}
      fill={fill}
      fillOpacity={fillOpacity ?? (isFlashing ? 0.94 : 1)}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      onPress={onPress}
    />
  );
}

export interface HexPreviewTileSvgProps {
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly isValid: boolean;
  readonly theme: Theme;
}

/**
 * Decoupled visual primitive for valid/invalid placement preview highlights.
 */
export function HexPreviewTileSvg({
  cx,
  cy,
  radius,
  isValid,
  theme,
}: HexPreviewTileSvgProps) {
  const color = isValid ? theme.success : theme.danger;
  return (
    <Path
      d={buildRoundedHexPath(cx, cy, radius)}
      fill={color}
      fillOpacity={0.58}
      stroke={color}
      strokeWidth={2.8}
      strokeLinejoin="round"
    />
  );
}

export function countTopRun(tiles: readonly string[]): number {
  if (tiles.length === 0) return 0;
  const top = tiles[tiles.length - 1];
  let count = 0;
  for (let i = tiles.length - 1; i >= 0; i -= 1) {
    if (tiles[i] !== top) break;
    count += 1;
  }
  return count;
}

export interface HexTileStackSvgProps {
  readonly cx: number;
  readonly baseCy: number;
  readonly radius: number;
  readonly tiles: readonly string[];
  readonly layerStepY: number;
  readonly maxVisibleLayers?: number;
  readonly badgeText?: string;
  readonly theme: Theme;
  readonly isDark: boolean;
  readonly isFlashing?: boolean;
  readonly onPress?: () => void;
}

/**
 * Renders a vertical stack by composing the exact same HexFilledTileSvg
 * primitive from bottom to top, guaranteeing 100% visual consistency with
 * single-tile variants like Hexa Lines.
 */
export function HexTileStackSvg({
  cx,
  baseCy,
  radius,
  tiles,
  layerStepY,
  maxVisibleLayers = 12,
  badgeText,
  theme,
  isDark,
  isFlashing = false,
  onPress,
}: HexTileStackSvgProps) {
  if (tiles.length === 0) {
    return null;
  }

  const visibleTiles =
    tiles.length > maxVisibleLayers
      ? tiles.slice(tiles.length - maxVisibleLayers)
      : tiles;
  const topCy = baseCy - (visibleTiles.length - 1) * layerStepY;
  const badgeFontSize = Math.max(14, Math.round(radius * 0.64));
  const badgeOffsetY = Math.round(badgeFontSize * 0.36);

  return (
    <G onPress={onPress}>
      {visibleTiles.map((colorKey, layerIdx) => (
        <HexFilledTileSvg
          key={`stack-layer-${layerIdx}`}
          cx={cx}
          cy={baseCy - layerIdx * layerStepY}
          radius={radius}
          colorKey={colorKey}
          theme={theme}
          isDark={isDark}
          isFlashing={isFlashing}
        />
      ))}
      {badgeText ? (
        <SvgText
          x={cx}
          y={topCy + badgeOffsetY}
          textAnchor="middle"
          fontSize={badgeFontSize}
          fontWeight="800"
          fontFamily="sans-serif"
          fill="#FFFFFF"
        >
          {badgeText}
        </SvgText>
      ) : null}
    </G>
  );
}
