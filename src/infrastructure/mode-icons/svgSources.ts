/** Raw SVG markup for home mode icons and the suite mark. */
import { buildRoundedHexPath } from '../board/BoardViewportMath';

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

export const HEXA_LINES_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(20, 48, 14.23, '#7B4BC9', '#4C2E7D', '2.00')}${hexPathTag(48, 48, 14.23, '#7B4BC9', '#4C2E7D', '2.00')}${hexPathTag(76, 48, 14.23, '#7B4BC9', '#4C2E7D', '2.00')}</svg>`;

export const HEXA_FIT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(22.8, 33.45, 17.07, '#2F9A4A', '#1D5F2E', '2.05')}${hexPathTag(56.4, 33.45, 17.07, '#E8A200', '#906400', '2.05')}${hexPathTag(39.6, 62.55, 17.07, '#2F9A4A', '#1D5F2E', '2.05')}${hexPathTag(73.2, 62.55, 17.07, '#E8A200', '#906400', '2.05')}</svg>`;

export const HEXA_SORT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(48, 57.5, 32, '#2F6BD6', '#1D4285', '2.80')}${hexPathTag(48, 48, 32, '#2F6BD6', '#1D4285', '2.80')}${hexPathTag(48, 38.5, 32, '#D9482B', '#872D1B', '2.80')}</svg>`;

export const HEXA_MERGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(48, 48, 38, '#E8A200', '#906400', '3.00')}<text x="48.00" y="60.60" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="700" font-size="36.00" fill="#1B1B1F" style="font-variant-numeric:tabular-nums">8</text></svg>`;

export const HEXA_BLOCK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96" aria-hidden="true" focusable="false">${hexPathTag(28.95, 31.5, 19.36, '#13968A', '#0C5D56', '2.32')}${hexPathTag(67.05, 31.5, 19.36, '#13968A', '#0C5D56', '2.32')}${hexPathTag(48, 64.5, 19.36, '#13968A', '#0C5D56', '2.32')}</svg>`;
