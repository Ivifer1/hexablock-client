import { blendHex, DARK_THEME, type Theme } from '../theme';

export const HEX_EMPTY_STROKE_WIDTH = 1.5;
export const HEX_FILLED_STROKE_WIDTH = 1.8;

export interface HexSurfaceStyle {
  readonly fill: string;
  readonly stroke: string;
  readonly strokeWidth: number;
}

export function isDarkTheme(theme: Theme): boolean {
  return theme.bg === DARK_THEME.bg;
}

/**
 * Canonical empty hexagon cell surface shared across all five game variants.
 */
export function resolveEmptyHexStyle(theme: Theme, isDark = isDarkTheme(theme)): HexSurfaceStyle {
  return {
    fill: theme.surfaceSubdued,
    stroke: blendHex(theme.borderDefault, theme.borderStrong, isDark ? 0.25 : 0.35),
    strokeWidth: HEX_EMPTY_STROKE_WIDTH,
  };
}

/**
 * Canonical filled hexagon tile surface shared across all five game variants.
 */
export function resolveFilledHexStyle(fillHex: string, isDark: boolean): HexSurfaceStyle {
  return {
    fill: fillHex,
    stroke: blendHex(fillHex, '#000000', isDark ? 0.3 : 0.24),
    strokeWidth: HEX_FILLED_STROKE_WIDTH,
  };
}
