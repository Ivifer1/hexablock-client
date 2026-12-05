import type { IMergeable } from '../../rules/imergeable';

function isValidMergeTileValue(value: number): boolean {
  return Number.isInteger(value) && value >= 2 && (value & (value - 1)) === 0;
}

/**
 * MergeTile (Value Object implementing IMergeable<MergeTile> - C-003)
 *
 * Immutable power-of-two numeric tile for Hexa Merge.
 * Enforces positive power-of-two invariants (>= 2) and encapsulates merge
 * compatibility and doubling so generic slide resolution uses tryMerge<T>.
 */
export class MergeTile implements IMergeable<MergeTile> {
  public readonly value: number;

  public constructor(value: number) {
    if (!isValidMergeTileValue(value)) {
      throw new Error(
        `MergeTile value must be a power of two >= 2, received: ${value}`,
      );
    }
    this.value = value;
    Object.freeze(this);
  }

  public canMergeWith(other: MergeTile): boolean {
    return this.value === other.value;
  }

  public mergeWith(other: MergeTile): MergeTile {
    if (!this.canMergeWith(other)) {
      throw new Error(
        `Cannot merge MergeTile(${this.value}) with incompatible MergeTile(${other.value}).`,
      );
    }
    return new MergeTile(this.value * 2);
  }

  public equals(other: MergeTile): boolean {
    return this.value === other.value;
  }
}
