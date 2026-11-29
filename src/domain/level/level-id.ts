import type { LevelIndex } from '../progress/level-index';
import type { VariantId } from '../progress/variant-id';

/**
 * LevelId (Value Object - DDD)
 *
 * Composite immutable identity uniquely identifying a Level within a variant
 * (VariantId + LevelIndex).
 */
export class LevelId {
  public readonly variantId: VariantId;
  public readonly levelIndex: LevelIndex;

  private constructor(variantId: VariantId, levelIndex: LevelIndex) {
    this.variantId = variantId;
    this.levelIndex = levelIndex;
    Object.freeze(this);
  }

  public static of(variantId: VariantId, levelIndex: LevelIndex): LevelId {
    return new LevelId(variantId, levelIndex);
  }

  public get key(): string {
    return `${this.variantId.value}#${this.levelIndex.value}`;
  }

  public equals(other: LevelId | null | undefined): boolean {
    if (!other) return false;
    return (
      this.variantId.equals(other.variantId) &&
      this.levelIndex.equals(other.levelIndex)
    );
  }

  public toString(): string {
    return `LevelId(${this.key})`;
  }
}
