/**
 * HighScore (Value Object - DDD)
 *
 * Represents a non-negative integer score used for progress tracking (UC-004).
 *
 * Invariants:
 * - value must be a non-negative integer (>= 0).
 * - Immutable after construction (Object.freeze).
 */
export class HighScore {
  public readonly value: number;

  private constructor(value: number) {
    this.value = value;
    Object.freeze(this);
  }

  public static zero(): HighScore {
    return new HighScore(0);
  }

  public static of(value: number): HighScore {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`HighScore must be a non-negative integer (>= 0). Received: ${value}`);
    }
    return new HighScore(value);
  }

  public isGreaterThan(other: HighScore): boolean {
    return this.value > other.value;
  }

  public equals(other: HighScore | null | undefined): boolean {
    if (!other) return false;
    return this.value === other.value;
  }

  public toString(): string {
    return `HighScore(${this.value})`;
  }
}
