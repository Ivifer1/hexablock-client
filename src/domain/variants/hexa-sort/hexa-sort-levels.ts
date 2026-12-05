import type { HexaSortColor } from './color-stack';
import type { HexaSortLevelConfig } from './hexa-sort-types';

function freezeColors(colors: readonly HexaSortColor[]): readonly HexaSortColor[] {
  return Object.freeze(colors);
}

/**
 * 10 hand-crafted progressive Hexa Sort levels (FR-018) aligned with
 * hexablock-backend's HexaSortSection invariants (clearedStacks >= 1,
 * >= 2 unique colors, 1 <= minHeight <= maxHeight < 10, deterministic seed).
 *
 * Levels 1-3 start on an empty board to teach cascade mechanics;
 * Levels 4-10 progressively introduce pre-placed stacks, more colors,
 * taller mixed stacks, and higher goal counts.
 */
export const HEXA_SORT_LEVELS: readonly HexaSortLevelConfig[] = Object.freeze([
  Object.freeze({
    levelNumber: 1,
    clearedStacks: 3,
    colors: freezeColors(['rose', 'emerald', 'blue']),
    minHeight: 3,
    maxHeight: 5,
    maxSegmentsPerStack: 2,
    seed: 1001,
    initialStacks: Object.freeze([]),
  }),
  Object.freeze({
    levelNumber: 2,
    clearedStacks: 4,
    colors: freezeColors(['rose', 'emerald', 'blue']),
    minHeight: 3,
    maxHeight: 5,
    maxSegmentsPerStack: 2,
    seed: 1002,
    initialStacks: Object.freeze([]),
  }),
  Object.freeze({
    levelNumber: 3,
    clearedStacks: 4,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber']),
    minHeight: 2,
    maxHeight: 5,
    maxSegmentsPerStack: 2,
    seed: 1003,
    initialStacks: Object.freeze([]),
  }),
  Object.freeze({
    levelNumber: 4,
    clearedStacks: 5,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber']),
    minHeight: 2,
    maxHeight: 5,
    maxSegmentsPerStack: 2,
    seed: 1004,
    initialStacks: Object.freeze([
      { q: 0, r: 0, tiles: freezeColors(['emerald', 'emerald', 'rose', 'rose']) },
      { q: -1, r: 1, tiles: freezeColors(['blue', 'blue', 'amber']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 5,
    clearedStacks: 6,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet']),
    minHeight: 2,
    maxHeight: 6,
    maxSegmentsPerStack: 3,
    seed: 1005,
    initialStacks: Object.freeze([
      { q: 0, r: -1, tiles: freezeColors(['amber', 'amber', 'rose', 'rose']) },
      { q: 1, r: -1, tiles: freezeColors(['blue', 'blue', 'blue']) },
      { q: -1, r: 1, tiles: freezeColors(['emerald', 'emerald', 'violet']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 6,
    clearedStacks: 6,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet']),
    minHeight: 3,
    maxHeight: 6,
    maxSegmentsPerStack: 3,
    seed: 1006,
    initialStacks: Object.freeze([
      { q: 0, r: 0, tiles: freezeColors(['violet', 'violet', 'blue', 'blue']) },
      { q: 1, r: 0, tiles: freezeColors(['amber', 'amber', 'emerald', 'emerald']) },
      { q: -1, r: 0, tiles: freezeColors(['rose', 'rose', 'amber']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 7,
    clearedStacks: 7,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet']),
    minHeight: 3,
    maxHeight: 6,
    maxSegmentsPerStack: 3,
    seed: 1007,
    initialStacks: Object.freeze([
      { q: 0, r: -1, tiles: freezeColors(['rose', 'rose', 'violet', 'violet']) },
      { q: 1, r: -1, tiles: freezeColors(['emerald', 'emerald', 'blue']) },
      { q: -1, r: 1, tiles: freezeColors(['amber', 'amber', 'rose']) },
      { q: 0, r: 1, tiles: freezeColors(['blue', 'blue', 'emerald']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 8,
    clearedStacks: 8,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 3,
    maxHeight: 7,
    maxSegmentsPerStack: 3,
    seed: 1008,
    initialStacks: Object.freeze([
      { q: 0, r: 0, tiles: freezeColors(['cyan', 'cyan', 'rose', 'rose']) },
      { q: -1, r: 0, tiles: freezeColors(['amber', 'amber', 'emerald']) },
      { q: 1, r: 0, tiles: freezeColors(['violet', 'violet', 'blue']) },
      { q: 0, r: -1, tiles: freezeColors(['emerald', 'emerald', 'cyan']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 9,
    clearedStacks: 9,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 3,
    maxHeight: 7,
    maxSegmentsPerStack: 3,
    seed: 1009,
    initialStacks: Object.freeze([
      { q: 0, r: -1, tiles: freezeColors(['blue', 'blue', 'amber', 'amber']) },
      { q: 1, r: -1, tiles: freezeColors(['violet', 'violet', 'rose']) },
      { q: -1, r: 0, tiles: freezeColors(['cyan', 'cyan', 'emerald']) },
      { q: 1, r: 0, tiles: freezeColors(['rose', 'rose', 'cyan']) },
      { q: 0, r: 1, tiles: freezeColors(['emerald', 'emerald', 'violet']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 10,
    clearedStacks: 10,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 4,
    maxHeight: 7,
    maxSegmentsPerStack: 3,
    seed: 1010,
    initialStacks: Object.freeze([
      { q: 0, r: 0, tiles: freezeColors(['amber', 'amber', 'violet', 'violet', 'rose']) },
      { q: 0, r: -1, tiles: freezeColors(['emerald', 'emerald', 'blue', 'blue']) },
      { q: 1, r: -1, tiles: freezeColors(['cyan', 'cyan', 'amber', 'amber']) },
      { q: -1, r: 0, tiles: freezeColors(['rose', 'rose', 'emerald']) },
      { q: 1, r: 0, tiles: freezeColors(['blue', 'blue', 'cyan']) },
      { q: -1, r: 1, tiles: freezeColors(['violet', 'violet', 'rose']) },
    ]),
  }),
]);

export function findHexaSortLevel(levelNumber: number): HexaSortLevelConfig {
  const clamped = Math.max(1, Math.min(HEXA_SORT_LEVELS.length, Math.trunc(levelNumber)));
  return HEXA_SORT_LEVELS[clamped - 1];
}
