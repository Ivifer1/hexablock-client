/**
 * LevelIndex (Value Object - DDD)
 *
 * Represents a 1-based positive integer level identifier in level-based variants (UC-004).
 *
 * Invariants:
 * - value must be a positive integer (>= 1).
 * - Immutable after construction (Object.freeze).
 */
export class LevelIndex {
  public readonly value: number;

  private constructor(value: number) {
    this.value = value;
    Object.freeze(this);
  }

  public static of(value: number): LevelIndex {
    if (!Number.isInteger(value) || value < 1) {
      throw new Error(`LevelIndex must be a positive integer (>= 1). Received: ${value}`);
    }
    return new LevelIndex(value);
  }

  public equals(other: LevelIndex | null | undefined): boolean {
    if (!other) return false;
    return this.value === other.value;
  }

  public toString(): string {
    return `LevelIndex(${this.value})`;
  }
}
