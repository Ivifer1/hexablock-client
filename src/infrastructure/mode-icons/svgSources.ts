/** Raw SVG markup for home mode icons and the suite mark, aligned with real game palettes. */
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { NUMERIC_TILE_PALETTE } from '../board/renderers/NumericTileContentRenderer';
import { CELL_COLOR_PALETTE, resolvePieceBorderColor } from '../game/HexTileSvg';

function hexPathTag(
  cx: number,
  cy: number,
  r: number,
  fill: string,
  stroke: string,
  strokeWidth: string,
): string {
  return `<path d="${buildRoundedHexPath(cx, cy, r)}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`;
}

const LINES_GOLD_FILL = '#F59E0B';
const LINES_GOLD_STROKE = '#B45309';

const MERGE_8 = NUMERIC_TILE_PALETTE[8];

const FIT_VIOLET_FILL = CELL_COLOR_PALETTE.violet;
const FIT_VIOLET_STROKE = resolvePieceBorderColor(FIT_VIOLET_FILL, false);
const FIT_ORANGE_FILL = '#F97316';
const FIT_ORANGE_STROKE = resolvePieceBorderColor(FIT_ORANGE_FILL, false);

const SORT_DEEP_BLUE_FILL = '#1D4ED8';
const SORT_DEEP_BLUE_STROKE = resolvePieceBorderColor(SORT_DEEP_BLUE_FILL, false);
const SORT_BLUE_FILL = CELL_COLOR_PALETTE.blue;
const SORT_BLUE_STROKE = resolvePieceBorderColor(SORT_BLUE_FILL, false);
const SORT_SKY_FILL = '#38BDF8';
const SORT_SKY_STROKE = resolvePieceBorderColor(SORT_SKY_FILL, false);

const RELIC_ROSE_FILL = CELL_COLOR_PALETTE.rose;
const RELIC_ROSE_STROKE = resolvePieceBorderColor(RELIC_ROSE_FILL, false);

/** Hexa Lines icon: 3 luminous gold hexes along a 60° hex diagonal with the golden center energy line. */
export const HEXA_LINES_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(63.75, 20.72, 17.5, LINES_GOLD_FILL, LINES_GOLD_STROKE, '2.10')}${hexPathTag(48, 48, 17.5, LINES_GOLD_FILL, LINES_GOLD_STROKE, '2.10')}${hexPathTag(32.25, 75.28, 17.5, LINES_GOLD_FILL, LINES_GOLD_STROKE, '2.10')}<line x1="69.5" y1="10.8" x2="26.5" y2="85.2" stroke="#FEF3C7" stroke-width="7.5" stroke-linecap="round" opacity="0.26"/><line x1="69.5" y1="10.8" x2="26.5" y2="85.2" stroke="#FEF3C7" stroke-width="2.6" stroke-linecap="round" opacity="0.82"/></svg>`;

/** Hexa Fit icon: interlocking violet and orange pieces. */
export const HEXA_FIT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(22.8, 33.45, 17.07, FIT_VIOLET_FILL, FIT_VIOLET_STROKE, '2.05')}${hexPathTag(56.4, 33.45, 17.07, FIT_ORANGE_FILL, FIT_ORANGE_STROKE, '2.05')}${hexPathTag(39.6, 62.55, 17.07, FIT_VIOLET_FILL, FIT_VIOLET_STROKE, '2.05')}${hexPathTag(73.2, 62.55, 17.07, FIT_ORANGE_FILL, FIT_ORANGE_STROKE, '2.05')}</svg>`;

/** Hexa Sort icon: layered tonal blue stack (no number badge). */
export const HEXA_SORT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(48, 57.5, 32, SORT_DEEP_BLUE_FILL, SORT_DEEP_BLUE_STROKE, '2.80')}${hexPathTag(48, 48, 32, SORT_BLUE_FILL, SORT_BLUE_STROKE, '2.80')}${hexPathTag(48, 38.5, 32, SORT_SKY_FILL, SORT_SKY_STROKE, '2.80')}</svg>`;

/** Hexa Merge icon: real green "8" tile from NUMERIC_TILE_PALETTE with bold white digit. */
export const HEXA_MERGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(48, 48, 38, MERGE_8.fill, MERGE_8.stroke, '3.00')}<text x="48.00" y="60.60" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="36.00" fill="#FFFFFF" style="font-variant-numeric:tabular-nums">8</text></svg>`;

/** Hexa Relic icon: rounded rose hex matching Merge's silhouette with a crisp white relic diamond. */
export const HEXA_RELIC_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(48, 48, 38, RELIC_ROSE_FILL, RELIC_ROSE_STROKE, '3.00')}<polygon points="48,29 62,48 48,67 34,48" fill="#FFFFFF"/></svg>`;

export const HEXA_BLOCK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(28.95, 31.5, 19.36, '#13968A', '#0C5D56', '2.32')}${hexPathTag(67.05, 31.5, 19.36, '#13968A', '#0C5D56', '2.32')}${hexPathTag(48, 64.5, 19.36, '#13968A', '#0C5D56', '2.32')}</svg>`;
