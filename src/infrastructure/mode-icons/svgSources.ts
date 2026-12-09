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

const SUITE_TOP_CYAN = '#22D3EE';
const SUITE_LEFT_PRIMARY = '#0891B2';
const SUITE_RIGHT_DEEP = '#0E7490';
const SQRT3_OVER_2 = Math.sqrt(3) / 2;

/** Builds a single closed negative-space "H" cutout centered at (cx, cy), scaled to hex radius `r`. */
function buildSuiteHCutoutPath(cx: number, cy: number, r: number): string {
  const w = r * 0.8;
  const h = r * 0.88;
  const bar = r * 0.235;
  const mid = r * 0.215;
  const cr = bar * 0.45;

  const xL = cx - w / 2;
  const xLi = xL + bar;
  const xR = cx + w / 2;
  const xRi = xR - bar;
  const yT = cy - h / 2;
  const yB = cy + h / 2;
  const yMt = cy - mid / 2;
  const yMb = cy + mid / 2;

  const f = (n: number) => n.toFixed(2);
  return [
    `M ${f(xL)} ${f(yT + cr)}`,
    `Q ${f(xL)} ${f(yT)} ${f(xL + cr)} ${f(yT)}`,
    `L ${f(xLi - cr)} ${f(yT)}`,
    `Q ${f(xLi)} ${f(yT)} ${f(xLi)} ${f(yT + cr)}`,
    `L ${f(xLi)} ${f(yMt)}`,
    `L ${f(xRi)} ${f(yMt)}`,
    `L ${f(xRi)} ${f(yT + cr)}`,
    `Q ${f(xRi)} ${f(yT)} ${f(xRi + cr)} ${f(yT)}`,
    `L ${f(xR - cr)} ${f(yT)}`,
    `Q ${f(xR)} ${f(yT)} ${f(xR)} ${f(yT + cr)}`,
    `L ${f(xR)} ${f(yB - cr)}`,
    `Q ${f(xR)} ${f(yB)} ${f(xR - cr)} ${f(yB)}`,
    `L ${f(xRi + cr)} ${f(yB)}`,
    `Q ${f(xRi)} ${f(yB)} ${f(xRi)} ${f(yB - cr)}`,
    `L ${f(xRi)} ${f(yMb)}`,
    `L ${f(xLi)} ${f(yMb)}`,
    `L ${f(xLi)} ${f(yB - cr)}`,
    `Q ${f(xLi)} ${f(yB)} ${f(xLi - cr)} ${f(yB)}`,
    `L ${f(xL + cr)} ${f(yB)}`,
    `Q ${f(xL)} ${f(yB)} ${f(xL)} ${f(yB - cr)}`,
    'Z',
  ].join(' ');
}

/**
 * HexaBlock suite mark: 3-hex pyramid anchored at the shared 120° triple-point vertex
 * so all 3 inner face gaps stay identical (3.6px) while the bottom-left "H" hex is larger.
 */
function buildHexaBlockSuiteSvg(): string {
  const rBL = 23;
  const rTop = 16.5;
  const rBR = 16.5;
  const gap = 3.6;
  const s = gap / Math.sqrt(3);

  const hexes = [
    { x: 0, y: -(rTop + s), r: rTop, fill: SUITE_TOP_CYAN, hasH: false },
    { x: -(rBL + s) * SQRT3_OVER_2, y: (rBL + s) * 0.5, r: rBL, fill: SUITE_LEFT_PRIMARY, hasH: true },
    { x: (rBR + s) * SQRT3_OVER_2, y: (rBR + s) * 0.5, r: rBR, fill: SUITE_RIGHT_DEEP, hasH: false },
  ];

  const minX = Math.min(...hexes.map((h) => h.x - h.r * SQRT3_OVER_2));
  const maxX = Math.max(...hexes.map((h) => h.x + h.r * SQRT3_OVER_2));
  const minY = Math.min(...hexes.map((h) => h.y - h.r));
  const maxY = Math.max(...hexes.map((h) => h.y + h.r));
  const ox = 48 - (minX + maxX) / 2;
  const oy = 48 - (minY + maxY) / 2;

  const paths = hexes
    .map((h) => {
      const cx = h.x + ox;
      const cy = h.y + oy;
      const outer = buildRoundedHexPath(cx, cy, h.r);
      if (h.hasH) {
        return `<path d="${outer} ${buildSuiteHCutoutPath(cx, cy, h.r)}" fill="${h.fill}" fill-rule="evenodd"/>`;
      }
      return `<path d="${outer}" fill="${h.fill}"/>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${paths}</svg>`;
}

export const HEXA_BLOCK_SVG = buildHexaBlockSuiteSvg();
