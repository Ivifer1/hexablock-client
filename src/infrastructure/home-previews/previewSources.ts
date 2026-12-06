/**
 * Full-bleed hexagonal viewport SVG previews matching each real game's
 * geometry, palette, and tile rendering pipeline (`HexBoardSvg`,
 * `GameBoardView` + `NumericTileContentRenderer`, `HexStackBoardSvg`, and
 * `PolygonCellShapeRenderer`).
 *
 * Each preview renders in a 220×220 viewBox clipped to the inner hexagon of
 * `HexShowcaseFrame` so the game board fills the showcase edge-to-edge.
 * Kept in sync with `assets/ui/home-previews/*.svg` for Expo Go / Web / Jest.
 */
import { buildRoundedHexPath } from '../board/BoardViewportMath';
import { resolveNumericTilePalette } from '../board/renderers/NumericTileContentRenderer';
import {
  CELL_COLOR_PALETTE,
  axialToPixel,
  resolvePieceBorderColor,
} from '../game/HexTileSvg';
import { DARK_THEME, blendHex } from '../theme';

const VIEW_SIZE = 220;
const CENTER = VIEW_SIZE / 2;
const INNER_CLIP_HEX = buildRoundedHexPath(CENTER, CENTER, 98.5, 0.16);
const EMPTY_CELL_FILL = '#23293A';
const EMPTY_CELL_STROKE = '#30384F';

interface AxialCoord {
  readonly q: number;
  readonly r: number;
}

function coordKey(q: number, r: number): string {
  return `${q},${r}`;
}

function generateRegularHexCoords(radius: number): readonly AxialCoord[] {
  const coords: AxialCoord[] = [];
  for (let q = -radius; q <= radius; q += 1) {
    const rMin = Math.max(-radius, -q - radius);
    const rMax = Math.min(radius, -q + radius);
    for (let r = rMin; r <= rMax; r += 1) {
      coords.push({ q, r });
    }
  }
  return coords;
}

function fmt(value: number): string {
  return Number(value.toFixed(2)).toString();
}

function renderEmptyCell(
  cx: number,
  cy: number,
  radius: number,
  strokeWidth: number,
): string {
  return `<path d="${buildRoundedHexPath(cx, cy, radius)}" fill="${EMPTY_CELL_FILL}" stroke="${EMPTY_CELL_STROKE}" stroke-width="${fmt(strokeWidth)}" stroke-linejoin="round"/>`;
}

function renderFilledHexTile(
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  strokeWidth: number,
  strokeOverride?: string,
): string {
  const stroke = strokeOverride ?? resolvePieceBorderColor(fill, true);
  return `<path d="${buildRoundedHexPath(cx, cy, radius)}" fill="${fill}" stroke="${stroke}" stroke-width="${fmt(strokeWidth)}" stroke-linejoin="round"/>`;
}

function wrapFullBleedHexSvg(idPrefix: string, body: string): string {
  const clipId = `${idPrefix}-hex-clip`;
  const vigId = `${idPrefix}-hex-vignette`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${VIEW_SIZE}" height="${VIEW_SIZE}" viewBox="0 0 ${VIEW_SIZE} ${VIEW_SIZE}" fill="none">` +
    `<defs>` +
    `<clipPath id="${clipId}"><path d="${INNER_CLIP_HEX}"/></clipPath>` +
    `<radialGradient id="${vigId}" cx="50%" cy="50%" r="55%">` +
    `<stop offset="58%" stop-color="#151821" stop-opacity="0"/>` +
    `<stop offset="100%" stop-color="#0D1017" stop-opacity="0.62"/>` +
    `</radialGradient>` +
    `</defs>` +
    `<g clip-path="url(#${clipId})">${body}<rect x="0" y="0" width="${VIEW_SIZE}" height="${VIEW_SIZE}" fill="url(#${vigId})"/></g>` +
    `</svg>`
  );
}

/**
 * Hexa Lines preview: full-bleed hex board with calm tonal teal pieces and a
 * luminous gold completed line spanning the center row.
 */
function buildHexaLinesPreviewSvg(): string {
  const hexSize = 23.5;
  const drawRadius = 21.3;
  const coords = generateRegularHexCoords(3);

  const tonalPieces: Readonly<Record<string, string>> = {
    '-1,-2': '#0E7490',
    '0,-2': '#0891B2',
    '1,-2': '#0E7490',
    '2,-2': '#0891B2',
    '-2,-1': '#0E7490',
    '0,-1': '#0891B2',
    '1,-1': '#0D9488',
    '-2,1': '#0E7490',
    '-1,1': '#0891B2',
    '2,1': '#0D9488',
    '-2,2': '#0D9488',
    '-1,2': '#0891B2',
    '0,2': '#0E7490',
    '1,2': '#0891B2',
  };

  const cellsMarkup = coords
    .map(({ q, r }) => {
      const { x, y } = axialToPixel(q, r, hexSize);
      const cx = CENTER + x;
      const cy = CENTER + y;

      if (r === 0) {
        return renderFilledHexTile(cx, cy, drawRadius, '#F59E0B', 2, '#FDE68A');
      }

      const tone = tonalPieces[coordKey(q, r)];
      if (tone) {
        return renderFilledHexTile(cx, cy, drawRadius, tone, 1.6);
      }

      return renderEmptyCell(cx, cy, drawRadius, 1.4);
    })
    .join('');

  const goldGlow =
    `<line x1="12" y1="${CENTER}" x2="${VIEW_SIZE - 12}" y2="${CENTER}" stroke="#FEF3C7" stroke-width="10" stroke-linecap="round" opacity="0.16"/>` +
    `<line x1="12" y1="${CENTER}" x2="${VIEW_SIZE - 12}" y2="${CENTER}" stroke="#FEF3C7" stroke-width="2.5" stroke-linecap="round" opacity="0.55"/>`;

  return wrapFullBleedHexSvg('lines', `<g>${cellsMarkup}</g>${goldGlow}`);
}

function computeNumericFontSize(label: string): number {
  if (label.length <= 1) {
    return 17;
  }
  if (label.length === 2) {
    return 15;
  }
  return 12.5;
}

/**
 * Hexa Merge preview: full-bleed hex board with real `NUMERIC_TILE_PALETTE`
 * power-of-2 tiles and a luminous highlight border on the focal center tile.
 */
function buildHexaMergePreviewSvg(): string {
  const hexSize = 27.5;
  const drawRadius = 25.0;
  const coords = generateRegularHexCoords(3);

  const tileValues: Readonly<Record<string, number>> = {
    '0,-2': 4,
    '1,-2': 2,
    '-1,-1': 8,
    '0,-1': 128,
    '1,-1': 16,
    '2,-1': 2,
    '-2,0': 2,
    '-1,0': 32,
    '0,0': 64,
    '1,0': 32,
    '2,0': 4,
    '-2,1': 4,
    '-1,1': 16,
    '0,1': 8,
    '1,1': 4,
    '-1,2': 2,
    '0,2': 16,
  };

  const markup = coords
    .map(({ q, r }) => {
      const { x, y } = axialToPixel(q, r, hexSize);
      const cx = CENTER + x;
      const cy = CENTER + y;
      const value = tileValues[coordKey(q, r)];

      if (value === undefined) {
        return renderEmptyCell(cx, cy, drawRadius, 1.5);
      }

      const palette = resolveNumericTilePalette(value);
      const label = String(value);
      const fontSize = computeNumericFontSize(label);
      const textFill = palette.textColor ?? DARK_THEME.primaryFg;
      const isHero = q === 0 && r === 0;
      const stroke = isHero
        ? blendHex(palette.fill, '#FFFFFF', 0.52)
        : palette.stroke;
      const strokeWidth = isHero ? 2.2 : 1.6;

      return (
        `<path d="${buildRoundedHexPath(cx, cy, drawRadius)}" fill="${palette.fill}" stroke="${stroke}" stroke-width="${fmt(strokeWidth)}" stroke-linejoin="round"/>` +
        `<text x="${fmt(cx)}" y="${fmt(cy + fontSize * 0.36)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="${fmt(fontSize)}" fill="${textFill}">${label}</text>`
      );
    })
    .join('');

  return wrapFullBleedHexSvg('merge', `<g>${markup}</g>`);
}

function countTopRun(tiles: readonly string[]): number {
  if (tiles.length === 0) {
    return 0;
  }
  const top = tiles[tiles.length - 1];
  let count = 0;
  for (let i = tiles.length - 1; i >= 0; i -= 1) {
    if (tiles[i] !== top) {
      break;
    }
    count += 1;
  }
  return count;
}

/**
 * Hexa Sort preview: full-bleed hex board with back-to-front layered stacks
 * matching `HexStackBoardSvg` + `HexTileStackSvg` and bold white count badges.
 */
function buildHexaSortPreviewSvg(): string {
  const hexSize = 26.5;
  const drawRadius = 23.8;
  const layerStepY = 4.0;
  const centerY = CENTER + 12;

  const stacks: Readonly<Record<string, readonly string[]>> = {
    '0,-2': ['blue', 'blue', 'blue'],
    '-1,-1': ['amber', 'amber', 'cyan', 'cyan', 'cyan'],
    '1,-1': ['rose', 'emerald', 'emerald', 'emerald', 'emerald'],
    '-2,0': ['emerald', 'emerald'],
    '0,0': ['violet', 'violet', 'violet', 'violet', 'violet', 'violet'],
    '1,0': ['cyan', 'cyan', 'rose', 'rose', 'rose'],
    '-1,1': ['blue', 'blue', 'amber', 'amber', 'amber'],
    '1,1': ['violet', 'cyan', 'cyan', 'cyan'],
    '0,2': ['amber', 'rose', 'rose'],
  };

  const sortedCoords = [...generateRegularHexCoords(3)].sort((a, b) => {
    const pyA = axialToPixel(a.q, a.r, hexSize).y;
    const pyB = axialToPixel(b.q, b.r, hexSize).y;
    if (pyA !== pyB) {
      return pyA - pyB;
    }
    return a.q - b.q;
  });

  const baseLayer = sortedCoords
    .map(({ q, r }) => {
      const { x, y } = axialToPixel(q, r, hexSize);
      return renderEmptyCell(CENTER + x, centerY + y, drawRadius, 1.4);
    })
    .join('');

  const stacksLayer = sortedCoords
    .map(({ q, r }) => {
      const tiles = stacks[coordKey(q, r)];
      if (!tiles || tiles.length === 0) {
        return '';
      }

      const { x, y } = axialToPixel(q, r, hexSize);
      const cx = CENTER + x;
      const baseCy = centerY + y;
      const topCy = baseCy - (tiles.length - 1) * layerStepY;
      const badge = String(countTopRun(tiles));

      const layersMarkup = tiles
        .map((colorKey, layerIdx) =>
          renderFilledHexTile(
            cx,
            baseCy - layerIdx * layerStepY,
            drawRadius,
            CELL_COLOR_PALETTE[colorKey] ?? DARK_THEME.primary,
            1.5,
          ),
        )
        .join('');

      const badgeMarkup = `<text x="${fmt(cx)}" y="${fmt(topCy + 5.5)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="15" fill="#FFFFFF">${badge}</text>`;

      return `<g>${layersMarkup}${badgeMarkup}</g>`;
    })
    .join('');

  return wrapFullBleedHexSvg('sort', `<g>${baseLayer}</g><g>${stacksLayer}</g>`);
}

/**
 * Hexa Fit preview: full-bleed hex board with clean solid color-coded polyhex
 * pieces surrounding a 3-cell glowing target silhouette in the center.
 */
function buildHexaFitPreviewSvg(): string {
  const hexSize = 25.5;
  const drawRadius = 23.2;
  const coords = generateRegularHexCoords(3);

  const pieceColors: Readonly<Record<string, string>> = {
    // Emerald piece (left)
    '-1,-1': 'emerald',
    '-2,0': 'emerald',
    '-1,0': 'emerald',
    '-2,1': 'emerald',
    // Amber piece (top-right)
    '0,-2': 'amber',
    '1,-2': 'amber',
    '1,-1': 'amber',
    '2,-1': 'amber',
    // Violet piece (bottom-left)
    '-1,1': 'violet',
    '0,1': 'violet',
    '-1,2': 'violet',
    '0,2': 'violet',
    // Cyan piece (right)
    '2,0': 'cyan',
    '1,1': 'cyan',
    '2,1': 'cyan',
    '1,2': 'cyan',
    // Rose piece (top-left edge)
    '-2,-1': 'rose',
    '-1,-2': 'rose',
  };

  const targetGap = new Set(['0,-1', '0,0', '1,0']);

  const markup = coords
    .map(({ q, r }) => {
      const { x, y } = axialToPixel(q, r, hexSize);
      const cx = CENTER + x;
      const cy = CENTER + y;
      const key = coordKey(q, r);

      if (targetGap.has(key)) {
        return (
          `<path d="${buildRoundedHexPath(cx, cy, drawRadius)}" fill="#171C28" stroke="#F59E0B" stroke-opacity="0.85" stroke-width="2" stroke-dasharray="5 3" stroke-linejoin="round"/>` +
          `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="2.6" fill="#F59E0B" opacity="0.75"/>`
        );
      }

      const colorKey = pieceColors[key];
      if (colorKey) {
        return renderFilledHexTile(
          cx,
          cy,
          drawRadius,
          CELL_COLOR_PALETTE[colorKey] ?? DARK_THEME.primary,
          1.6,
        );
      }

      return renderEmptyCell(cx, cy, drawRadius, 1.4);
    })
    .join('');

  return wrapFullBleedHexSvg('fit', `<g>${markup}</g>`);
}

/**
 * Hexa Relic preview: full-bleed hex board showcasing a glowing rose Flor
 * ring pattern with tile point badges and a radiant relic prism at center.
 */
function buildHexaRelicPreviewSvg(): string {
  const hexSize = 26;
  const drawRadius = 23.4;
  const coords = generateRegularHexCoords(3);

  const ringValues: Readonly<Record<string, { color: string; value: number }>> = {
    '1,0': { color: 'rose', value: 25 },
    '1,-1': { color: 'rose', value: 20 },
    '0,-1': { color: 'rose', value: 25 },
    '-1,0': { color: 'rose', value: 15 },
    '-1,1': { color: 'rose', value: 20 },
    '0,1': { color: 'rose', value: 25 },
    '-2,1': { color: 'cyan', value: 15 },
    '2,-1': { color: 'violet', value: 20 },
  };

  const markup = coords
    .map(({ q, r }) => {
      const { x, y } = axialToPixel(q, r, hexSize);
      const cx = CENTER + x;
      const cy = CENTER + y;
      const key = coordKey(q, r);

      if (q === 0 && r === 0) {
        return (
          renderFilledHexTile(cx, cy, drawRadius, '#F59E0B', 2.2, '#FDE68A') +
          `<polygon points="${fmt(cx)},${fmt(cy - 10)} ${fmt(cx + 8)},${fmt(cy)} ${fmt(cx)},${fmt(cy + 10)} ${fmt(cx - 8)},${fmt(cy)}" fill="#FFFFFF" fill-opacity="0.92"/>`
        );
      }

      const tile = ringValues[key];
      if (tile) {
        const isRing = tile.color === 'rose';
        const fill = CELL_COLOR_PALETTE[tile.color] ?? '#E11D48';
        return (
          renderFilledHexTile(cx, cy, drawRadius, fill, isRing ? 2.2 : 1.6, isRing ? '#FDE68A' : undefined) +
          `<text x="${fmt(cx)}" y="${fmt(cy + 5)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="13" fill="#FFFFFF">${tile.value}</text>`
        );
      }

      return renderEmptyCell(cx, cy, drawRadius, 1.4);
    })
    .join('');

  return wrapFullBleedHexSvg('relic', `<g>${markup}</g>`);
}

export const HEXA_LINES_PREVIEW_SVG = buildHexaLinesPreviewSvg();
export const HEXA_MERGE_PREVIEW_SVG = buildHexaMergePreviewSvg();
export const HEXA_SORT_PREVIEW_SVG = buildHexaSortPreviewSvg();
export const HEXA_FIT_PREVIEW_SVG = buildHexaFitPreviewSvg();
export const HEXA_RELIC_PREVIEW_SVG = buildHexaRelicPreviewSvg();
