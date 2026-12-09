import {
  FIT_PIECE_PALETTE,
  type FitAxialCoord,
  type FitLevelPieceSpec,
  type FitStarThreshold,
  type HexaFitLevelConfig,
} from '../../domain/variants/hexa-fit';
import type { RemoteLevelPayload } from './sort-level.mapper';

export interface RemoteFitLevelPayload extends RemoteLevelPayload {
  readonly name?: {
    readonly es?: unknown;
    readonly en?: unknown;
  };
  readonly fit?: {
    readonly pieces?: unknown;
    readonly stars?: unknown;
  };
}

function parsePositiveInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : null;
}

function parseAxialCoord(raw: unknown): FitAxialCoord | null {
  if (!Array.isArray(raw) || raw.length < 2) {
    return null;
  }
  const [q, r] = raw as readonly unknown[];
  if (typeof q !== 'number' || typeof r !== 'number') {
    return null;
  }
  if (!Number.isInteger(q) || !Number.isInteger(r)) {
    return null;
  }
  return Object.freeze({ q, r });
}

function parseAxialList(raw: unknown): readonly FitAxialCoord[] | null {
  if (!Array.isArray(raw) || raw.length === 0) {
    return null;
  }
  const coords: FitAxialCoord[] = [];
  for (const item of raw) {
    const parsed = parseAxialCoord(item);
    if (!parsed) {
      return null;
    }
    coords.push(parsed);
  }
  return Object.freeze(coords);
}

function parsePieces(rawPieces: unknown): readonly FitLevelPieceSpec[] | null {
  if (!Array.isArray(rawPieces) || rawPieces.length === 0) {
    return null;
  }
  const pieces: FitLevelPieceSpec[] = [];
  for (let i = 0; i < rawPieces.length; i += 1) {
    const entry = rawPieces[i] as { readonly id?: unknown; readonly cells?: unknown } | null;
    if (!entry || typeof entry.id !== 'string' || entry.id.trim().length === 0) {
      return null;
    }
    const cells = parseAxialList(entry.cells);
    if (!cells) {
      return null;
    }
    pieces.push(
      Object.freeze({
        id: entry.id.trim(),
        color: FIT_PIECE_PALETTE[i % FIT_PIECE_PALETTE.length],
        cells,
      }),
    );
  }
  return Object.freeze(pieces);
}

function parseStarThresholds(rawStars: unknown): readonly FitStarThreshold[] {
  if (!Array.isArray(rawStars)) {
    return Object.freeze([]);
  }
  const thresholds: FitStarThreshold[] = [];
  for (const item of rawStars) {
    const entry = item as {
      readonly stars?: unknown;
      readonly maxMoves?: unknown;
      readonly maxSeconds?: unknown;
    } | null;
    const stars = entry?.stars;
    const maxMoves = parsePositiveInt(entry?.maxMoves);
    const maxSeconds = parsePositiveInt(entry?.maxSeconds);
    if ((stars === 2 || stars === 3) && maxMoves !== null && maxSeconds !== null) {
      thresholds.push(Object.freeze({ stars, maxMoves, maxSeconds }));
    }
  }
  return Object.freeze(thresholds);
}

function nonEmptyString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

/**
 * Pure mapper converting a backend Level JSON (docs/specs/level-format.md Hexa Fit section)
 * into the client domain HexaFitLevelConfig.
 */
export function mapRemoteFitLevel(raw: RemoteFitLevelPayload): HexaFitLevelConfig | null {
  const order = parsePositiveInt(raw.order);
  const boardCells = parseAxialList(raw.board?.cells);
  const pieces = parsePieces(raw.fit?.pieces);
  if (order === null || !boardCells || !pieces) {
    return null;
  }

  const totalArea = pieces.reduce((sum, piece) => sum + piece.cells.length, 0);
  if (totalArea !== boardCells.length) {
    return null;
  }

  return Object.freeze({
    levelNumber: order,
    id: nonEmptyString(raw.id, `fit-${String(order).padStart(3, '0')}`),
    name: Object.freeze({
      es: nonEmptyString(raw.name?.es, `Nivel ${order}`),
      en: nonEmptyString(raw.name?.en, `Level ${order}`),
    }),
    boardCells,
    pieces,
    stars: parseStarThresholds(raw.fit?.stars),
  });
}
