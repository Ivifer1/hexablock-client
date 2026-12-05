/** Raw SVG markup matching `assets/ui/home-previews/*.svg` for Expo Go / Web / Jest. */
import { buildRoundedHexPath, buildRoundedPolygonPath } from '../board/BoardViewportMath';

const HONEYCOMB_CENTERS: readonly (readonly [number, number])[] = [
  [62.3, 40],
  [90, 40],
  [117.7, 40],
  [48.45, 64],
  [76.15, 64],
  [103.85, 64],
  [131.55, 64],
  [34.6, 88],
  [62.3, 88],
  [90, 88],
  [117.7, 88],
  [145.4, 88],
  [48.45, 112],
  [76.15, 112],
  [103.85, 112],
  [131.55, 112],
  [62.3, 136],
  [90, 136],
  [117.7, 136],
];

const HONEYCOMB_CELLS = HONEYCOMB_CENTERS.map(
  ([cx, cy]) => `<path d="${buildRoundedHexPath(cx, cy, 14.5)}"/>`,
).join('');

const HONEYCOMB_GROUP = `<g fill="#1C2233" stroke="#2E3750" stroke-width="1.2" stroke-linejoin="round">${HONEYCOMB_CELLS}</g>`;

function beveledHex(cx: number, cy: number, top: string, bevel: string, stroke: string): string {
  const r = 14.5;
  const d = 5;
  const bevelPath = buildRoundedHexPath(cx, cy + d, r);
  const topPath = buildRoundedHexPath(cx, cy, r);

  return (
    `<path d="${bevelPath}" fill="${bevel}"/>` +
    `<path d="${topPath}" fill="${top}" stroke="${stroke}" stroke-width="1.3" stroke-linejoin="round"/>`
  );
}

function mergePreviewTile(
  cx: number,
  cy: number,
  top: string,
  bevel: string,
  stroke: string,
  label: string,
  textFill: string,
): string {
  const r = 21;
  const bevelPath = buildRoundedHexPath(cx, cy + 6, r);
  const topPath = buildRoundedHexPath(cx, cy, r);
  return (
    `<path d="${bevelPath}" fill="${bevel}"/>` +
    `<path d="${topPath}" fill="${top}" stroke="${stroke}" stroke-width="1.6"/>` +
    `<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="18" fill="${textFill}">${label}</text>`
  );
}

function sortPreviewSlice(
  cx: number,
  topY: number,
  halfW: number,
  sideOffsetY: number,
  midH: number,
  fill: string,
  stroke: string,
): string {
  const path = buildRoundedPolygonPath([
    { x: cx, y: topY },
    { x: cx + halfW, y: topY + sideOffsetY },
    { x: cx + halfW, y: topY + sideOffsetY + midH },
    { x: cx, y: topY + sideOffsetY * 2 + midH },
    { x: cx - halfW, y: topY + sideOffsetY + midH },
    { x: cx - halfW, y: topY + sideOffsetY },
  ]);
  return `<path d="${path}" fill="${fill}" stroke="${stroke}"/>`;
}

export const HEXA_LINES_PREVIEW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180" fill="none">${HONEYCOMB_GROUP}${beveledHex(62.3, 40, '#7B4BC9', '#552F96', '#9F75E8')}${beveledHex(90, 40, '#7B4BC9', '#552F96', '#9F75E8')}${beveledHex(117.7, 40, '#7B4BC9', '#552F96', '#9F75E8')}${beveledHex(131.55, 64, '#7B4BC9', '#552F96', '#9F75E8')}${beveledHex(48.45, 64, '#14B8A6', '#0E7490', '#22D3EE')}${beveledHex(34.6, 88, '#0891B2', '#0E7490', '#22D3EE')}${beveledHex(62.3, 88, '#14B8A6', '#0E7490', '#22D3EE')}${beveledHex(48.45, 112, '#0891B2', '#0E7490', '#22D3EE')}${beveledHex(117.7, 88, '#F59E0B', '#B45309', '#FCD34D')}${beveledHex(103.85, 112, '#E8A200', '#B45309', '#FCD34D')}${beveledHex(131.55, 112, '#F59E0B', '#B45309', '#FCD34D')}${beveledHex(117.7, 136, '#E8A200', '#B45309', '#FCD34D')}</svg>`;

export const HEXA_MERGE_PREVIEW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180" fill="none">${HONEYCOMB_GROUP}<g stroke-linejoin="round">${mergePreviewTile(90, 60, '#0891B2', '#0E7490', '#22D3EE', '16', '#FFFFFF')}${mergePreviewTile(56, 110, '#059669', '#065F46', '#34D399', '4', '#FFFFFF')}${mergePreviewTile(124, 110, '#E8A200', '#906400', '#FCD34D', '8', '#1B1B1F')}</g></svg>`;

export const HEXA_SORT_PREVIEW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180" fill="none">${HONEYCOMB_GROUP}<g stroke-linejoin="round" stroke-width="1.4">${sortPreviewSlice(50, 104, 18, 10.4, 16.6, '#2F6BD6', '#1D4285')}${sortPreviewSlice(50, 95, 18, 10.4, 16.6, '#7C3AED', '#4C1D95')}${sortPreviewSlice(50, 86, 18, 10.4, 16.6, '#D9482B', '#872D1B')}${sortPreviewSlice(130, 104, 18, 10.4, 16.6, '#059669', '#065F46')}${sortPreviewSlice(130, 95, 18, 10.4, 16.6, '#E8A200', '#906400')}${sortPreviewSlice(130, 86, 18, 10.4, 16.6, '#0891B2', '#0E7490')}${sortPreviewSlice(90, 74, 20, 11.5, 18.5, '#2F6BD6', '#1D4285')}${sortPreviewSlice(90, 64, 20, 11.5, 18.5, '#2F6BD6', '#60A5FA')}${sortPreviewSlice(90, 54, 20, 11.5, 18.5, '#D9482B', '#FB7185')}${sortPreviewSlice(90, 44, 20, 11.5, 18.5, '#EF4444', '#FCA5A5')}</g></svg>`;

export const HEXA_FIT_PREVIEW_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180" fill="none">${HONEYCOMB_GROUP}<path d="${buildRoundedHexPath(90, 92, 46)}" fill="none" stroke="#F59E0B" stroke-width="1.8" stroke-dasharray="4 3" stroke-linejoin="round" stroke-opacity="0.7"/>${beveledHex(76.15, 64, '#2F9A4A', '#1D5F2E', '#4ADE80')}${beveledHex(62.3, 88, '#2F9A4A', '#1D5F2E', '#4ADE80')}${beveledHex(90, 88, '#2F9A4A', '#1D5F2E', '#4ADE80')}${beveledHex(103.85, 64, '#E8A200', '#906400', '#FCD34D')}${beveledHex(117.7, 88, '#E8A200', '#906400', '#FCD34D')}${beveledHex(103.85, 112, '#E8A200', '#906400', '#FCD34D')}${beveledHex(76.15, 112, '#7B4BC9', '#552F96', '#A78BFA')}${beveledHex(90, 136, '#7B4BC9', '#552F96', '#A78BFA')}</svg>`;
