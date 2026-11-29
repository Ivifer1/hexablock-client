/**
 * StarRating (Value Object - DDD)
 *
 * Represents a level completion rating between 0 and 3 stars (UC-004).
 *
 * Invariants:
 * - value must be an integer in [0, 3].
 * - Immutable after construction (Object.freeze).
 */
export class StarRating {
  public static readonly MIN_STARS = 0;
  public static readonly MAX_STARS = 3;

  public readonly value: number;

  private constructor(value: number) {
    this.value = value;
    Object.freeze(this);
  }

  public static zero(): StarRating {
    return new StarRating(0);
  }

  public static of(value: number): StarRating {
    if (
      !Number.isInteger(value) ||
      value < StarRating.MIN_STARS ||
      value > StarRating.MAX_STARS
    ) {
      throw new Error(
        `StarRating must be an integer between ${StarRating.MIN_STARS} and ${StarRating.MAX_STARS}. Received: ${value}`,
      );
    }
    return new StarRating(value);
  }

  public isBetterThan(other: StarRating): boolean {
    return this.value > other.value;
  }

  public equals(other: StarRating | null | undefined): boolean {
    if (!other) return false;
    return this.value === other.value;
  }

  public toString(): string {
    return `StarRating(${this.value})`;
  }
}
