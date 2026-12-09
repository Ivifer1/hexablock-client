import { CarveHolesShapeModifier } from '../../topology/board-shape-modifier';
import { HexCoord } from '../../topology/hex-coord';
import type { HexaSortColor } from './color-stack';
import rawSortLevels from './hexa-sort-levels.json';
import type { HexaSortLevelConfig } from './hexa-sort-types';

interface RawInitialStack {
  readonly q: number;
  readonly r: number;
  readonly tiles: readonly HexaSortColor[];
}

interface RawSortLevelSpec {
  readonly levelNumber: number;
  readonly clearedStacks: number;
  readonly clearThreshold: number;
  readonly colors: readonly HexaSortColor[];
  readonly minHeight: number;
  readonly maxHeight: number;
  readonly maxSegmentsPerStack: number;
  readonly seed: number;
  readonly holes?: readonly (readonly [number, number])[];
  readonly initialStacks?: readonly RawInitialStack[];
}

function hydrateSortLevel(raw: RawSortLevelSpec): HexaSortLevelConfig {
  const shapeModifiers =
    raw.holes && raw.holes.length > 0
      ? Object.freeze([
          new CarveHolesShapeModifier<HexCoord>(
            raw.holes.map(([q, r]) => new HexCoord(q, r)),
          ),
        ])
      : undefined;

  const initialStacks = raw.initialStacks
    ? Object.freeze(
        raw.initialStacks.map((stack) =>
          Object.freeze({
            q: stack.q,
            r: stack.r,
            tiles: Object.freeze([...stack.tiles]),
          }),
        ),
      )
    : undefined;

  return Object.freeze({
    levelNumber: raw.levelNumber,
    clearedStacks: raw.clearedStacks,
    clearThreshold: raw.clearThreshold,
    colors: Object.freeze([...raw.colors]),
    minHeight: raw.minHeight,
    maxHeight: raw.maxHeight,
    maxSegmentsPerStack: raw.maxSegmentsPerStack,
    seed: raw.seed,
    ...(shapeModifiers ? { shapeModifiers } : {}),
    ...(initialStacks ? { initialStacks } : {}),
  });
}

const RAW_SORT_LEVELS = rawSortLevels as unknown as readonly RawSortLevelSpec[];

/**
 * 10 hand-crafted progressive Hexa Sort levels (FR-018) loaded from
 * hexa-sort-levels.json configuration.
 */
export const HEXA_SORT_LEVELS: readonly HexaSortLevelConfig[] = Object.freeze(
  RAW_SORT_LEVELS.map(hydrateSortLevel),
);

export function findHexaSortLevel(levelNumber: number): HexaSortLevelConfig {
  const clamped = Math.max(1, Math.min(HEXA_SORT_LEVELS.length, Math.trunc(levelNumber)));
  return HEXA_SORT_LEVELS[clamped - 1];
}
