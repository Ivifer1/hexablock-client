import { validateLevelIndex, type LevelIndex } from '../progress/level-index';
import { validateVariantId, type VariantId } from '../progress/variant-id';

/**
 * LevelId (Data Type)
 *
 * Composite identifier uniquely identifying a Level within a variant
 * (VariantId + LevelIndex).
 */
export interface LevelId {
  readonly variantId: VariantId;
  readonly levelIndex: LevelIndex;
}

export function createLevelId(variantId: VariantId, levelIndex: LevelIndex): LevelId {
  return Object.freeze({
    variantId: validateVariantId(variantId),
    levelIndex: validateLevelIndex(levelIndex),
  });
}

export function levelIdKey(id: LevelId): string {
  return `${id.variantId}#${id.levelIndex}`;
}

export function levelIdEquals(a: LevelId | null | undefined, b: LevelId | null | undefined): boolean {
  if (!a || !b) return false;
  return a.variantId === b.variantId && a.levelIndex === b.levelIndex;
}
