import { CarveHolesShapeModifier } from '../../topology/board-shape-modifier';
import { HexCoord } from '../../topology/hex-coord';
import type { HexaSortColor } from './color-stack';
import type { HexaSortLevelConfig } from './hexa-sort-types';

function freezeColors(colors: readonly HexaSortColor[]): readonly HexaSortColor[] {
  return Object.freeze(colors);
}

function carveHoles(...coords: readonly (readonly [number, number])[]) {
  return Object.freeze([
    new CarveHolesShapeModifier<HexCoord>(coords.map(([q, r]) => new HexCoord(q, r))),
  ]);
}

/**
 * 10 hand-crafted progressive Hexa Sort levels (FR-018) aligned with
 * hexablock-backend's HexaSortSection invariants (clearedStacks >= 1,
 * >= 2 unique colors, 1 <= minHeight <= maxHeight < clearThreshold, deterministic seed).
 *
 * Difficulty scales across three axes:
 * - Generic CarveHolesShapeModifier map modifiers (19 cells in L1 down to 14 cells in L10).
 * - Progressive stack clear threshold (10 in L1-L2 up to 15 in L10).
 * - More colors (4 -> 5 -> 6), mixed initial stacks from L1, and 3-4 segments per stack.
 */
export const HEXA_SORT_LEVELS: readonly HexaSortLevelConfig[] = Object.freeze([
  Object.freeze({
    levelNumber: 1,
    clearedStacks: 4,
    clearThreshold: 10,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber']),
    minHeight: 3,
    maxHeight: 5,
    maxSegmentsPerStack: 3,
    seed: 1001,
    initialStacks: Object.freeze([
      { q: -2, r: 2, tiles: freezeColors(['emerald', 'emerald', 'rose', 'rose']) },
      { q: 2, r: -2, tiles: freezeColors(['amber', 'amber', 'blue', 'blue']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 2,
    clearedStacks: 5,
    clearThreshold: 10,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber']),
    minHeight: 3,
    maxHeight: 5,
    maxSegmentsPerStack: 3,
    seed: 1002,
    shapeModifiers: carveHoles([0, 0]),
    initialStacks: Object.freeze([
      { q: -1, r: 0, tiles: freezeColors(['rose', 'rose', 'amber', 'amber']) },
      { q: 1, r: 0, tiles: freezeColors(['blue', 'blue', 'emerald', 'emerald']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 3,
    clearedStacks: 5,
    clearThreshold: 11,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet']),
    minHeight: 3,
    maxHeight: 6,
    maxSegmentsPerStack: 3,
    seed: 1003,
    shapeModifiers: carveHoles([0, 0]),
    initialStacks: Object.freeze([
      { q: 0, r: -1, tiles: freezeColors(['violet', 'violet', 'rose', 'rose']) },
      { q: -1, r: 1, tiles: freezeColors(['emerald', 'emerald', 'amber']) },
      { q: 1, r: 0, tiles: freezeColors(['blue', 'blue', 'violet']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 4,
    clearedStacks: 6,
    clearThreshold: 11,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet']),
    minHeight: 3,
    maxHeight: 6,
    maxSegmentsPerStack: 3,
    seed: 1004,
    shapeModifiers: carveHoles([-1, 0], [1, 0]),
    initialStacks: Object.freeze([
      { q: 0, r: 0, tiles: freezeColors(['emerald', 'emerald', 'rose', 'rose']) },
      { q: 0, r: -1, tiles: freezeColors(['blue', 'blue', 'amber', 'amber']) },
      { q: -1, r: 1, tiles: freezeColors(['violet', 'violet', 'emerald']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 5,
    clearedStacks: 6,
    clearThreshold: 12,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 3,
    maxHeight: 6,
    maxSegmentsPerStack: 3,
    seed: 1005,
    shapeModifiers: carveHoles([0, -1], [0, 1]),
    initialStacks: Object.freeze([
      { q: 0, r: 0, tiles: freezeColors(['amber', 'amber', 'rose', 'rose']) },
      { q: 1, r: -1, tiles: freezeColors(['blue', 'blue', 'cyan', 'cyan']) },
      { q: -1, r: 1, tiles: freezeColors(['emerald', 'emerald', 'violet']) },
      { q: 1, r: 0, tiles: freezeColors(['cyan', 'cyan', 'amber']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 6,
    clearedStacks: 7,
    clearThreshold: 12,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 3,
    maxHeight: 7,
    maxSegmentsPerStack: 3,
    seed: 1006,
    shapeModifiers: carveHoles([0, 0], [1, -1], [-1, 1]),
    initialStacks: Object.freeze([
      { q: 0, r: -1, tiles: freezeColors(['violet', 'violet', 'blue', 'blue']) },
      { q: 1, r: 0, tiles: freezeColors(['amber', 'amber', 'emerald', 'emerald']) },
      { q: -1, r: 0, tiles: freezeColors(['rose', 'rose', 'cyan', 'cyan']) },
      { q: 0, r: 1, tiles: freezeColors(['emerald', 'emerald', 'amber']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 7,
    clearedStacks: 8,
    clearThreshold: 13,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 3,
    maxHeight: 7,
    maxSegmentsPerStack: 3,
    seed: 1007,
    shapeModifiers: carveHoles([-1, 0], [1, -1], [0, 1]),
    initialStacks: Object.freeze([
      { q: 0, r: -1, tiles: freezeColors(['rose', 'rose', 'violet', 'violet']) },
      { q: 0, r: 0, tiles: freezeColors(['emerald', 'emerald', 'blue', 'blue']) },
      { q: -1, r: 1, tiles: freezeColors(['amber', 'amber', 'cyan', 'cyan']) },
      { q: 1, r: 0, tiles: freezeColors(['blue', 'blue', 'rose']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 8,
    clearedStacks: 9,
    clearThreshold: 13,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 4,
    maxHeight: 7,
    maxSegmentsPerStack: 4,
    seed: 1008,
    shapeModifiers: carveHoles([0, 0], [-1, 0], [1, -1], [0, 1]),
    initialStacks: Object.freeze([
      { q: 0, r: -1, tiles: freezeColors(['cyan', 'cyan', 'rose', 'rose', 'amber']) },
      { q: 1, r: 0, tiles: freezeColors(['violet', 'violet', 'blue', 'blue']) },
      { q: -1, r: 1, tiles: freezeColors(['amber', 'amber', 'emerald', 'emerald']) },
      { q: 2, r: -1, tiles: freezeColors(['emerald', 'emerald', 'cyan']) },
      { q: -2, r: 1, tiles: freezeColors(['rose', 'rose', 'violet']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 9,
    clearedStacks: 10,
    clearThreshold: 14,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 4,
    maxHeight: 8,
    maxSegmentsPerStack: 4,
    seed: 1009,
    shapeModifiers: carveHoles([-1, 0], [1, 0], [0, -1], [0, 1]),
    initialStacks: Object.freeze([
      { q: 0, r: 0, tiles: freezeColors(['blue', 'blue', 'amber', 'amber', 'violet']) },
      { q: 1, r: -1, tiles: freezeColors(['violet', 'violet', 'rose', 'rose']) },
      { q: -1, r: 1, tiles: freezeColors(['cyan', 'cyan', 'emerald', 'emerald']) },
      { q: 2, r: -2, tiles: freezeColors(['rose', 'rose', 'cyan']) },
      { q: -2, r: 2, tiles: freezeColors(['emerald', 'emerald', 'blue']) },
    ]),
  }),
  Object.freeze({
    levelNumber: 10,
    clearedStacks: 12,
    clearThreshold: 15,
    colors: freezeColors(['rose', 'emerald', 'blue', 'amber', 'violet', 'cyan']),
    minHeight: 4,
    maxHeight: 8,
    maxSegmentsPerStack: 4,
    seed: 1010,
    shapeModifiers: carveHoles([0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]),
    initialStacks: Object.freeze([
      { q: 1, r: -1, tiles: freezeColors(['amber', 'amber', 'violet', 'violet', 'rose']) },
      { q: -1, r: 1, tiles: freezeColors(['emerald', 'emerald', 'blue', 'blue', 'cyan']) },
      { q: 2, r: -1, tiles: freezeColors(['cyan', 'cyan', 'amber', 'amber']) },
      { q: -2, r: 1, tiles: freezeColors(['rose', 'rose', 'emerald', 'emerald']) },
      { q: 0, r: -2, tiles: freezeColors(['blue', 'blue', 'violet']) },
      { q: 0, r: 2, tiles: freezeColors(['violet', 'violet', 'rose']) },
    ]),
  }),
]);

export function findHexaSortLevel(levelNumber: number): HexaSortLevelConfig {
  const clamped = Math.max(1, Math.min(HEXA_SORT_LEVELS.length, Math.trunc(levelNumber)));
  return HEXA_SORT_LEVELS[clamped - 1];
}
