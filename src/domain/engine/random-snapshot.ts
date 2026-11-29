/**
 * RandomSnapshot (Value Object - DDD)
 *
 * Encapsulates an immutable PRNG state value captured via IRandom.snapshot()
 * to support deterministic anti-cheat Undo/Redo restoration (UC-003).
 *
 * Invariants:
 * - value must be a finite integer.
 * - Immutable after construction (Object.freeze).
 */
export class RandomSnapshot {
  public readonly value: number;

  private constructor(value: number) {
    this.value = value;
    Object.freeze(this);
  }

  /**
   * Creates a validated RandomSnapshot from a finite integer PRNG state.
   */
  public static of(value: number): RandomSnapshot {
    if (!Number.isInteger(value)) {
      throw new Error(`RandomSnapshot value must be a finite integer. Received: ${value}`);
    }
    return new RandomSnapshot(value);
  }

  public equals(other: RandomSnapshot | null | undefined): boolean {
    if (!other) return false;
    return this.value === other.value;
  }

  public toString(): string {
    return `RandomSnapshot(${this.value})`;
  }
}
