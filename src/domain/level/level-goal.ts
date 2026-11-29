/**
 * LevelGoal (Value Object - DDD)
 *
 * Represents a single objective required to win a level (e.g. clear N stacks,
 * cover the figure, reach target score).
 *
 * Invariants:
 * - type must be a non-empty, non-whitespace identifier.
 * - targetCount must be a positive integer (>= 1).
 * - Immutable after construction (Object.freeze).
 */
export class LevelGoal {
  public readonly type: string;
  public readonly targetCount: number;

  private constructor(type: string, targetCount: number) {
    this.type = type;
    this.targetCount = targetCount;
    Object.freeze(this);
  }

  public static of(type: string, targetCount: number): LevelGoal {
    const normalized = type.trim();
    if (normalized.length === 0) {
      throw new Error('LevelGoal type must not be empty');
    }
    if (!Number.isInteger(targetCount) || targetCount < 1) {
      throw new Error(
        `LevelGoal targetCount must be a positive integer (>= 1). Received: ${targetCount}`,
      );
    }
    return new LevelGoal(normalized, targetCount);
  }

  public equals(other: LevelGoal | null | undefined): boolean {
    if (!other) return false;
    return this.type === other.type && this.targetCount === other.targetCount;
  }

  public toString(): string {
    return `LevelGoal(${this.type}:${this.targetCount})`;
  }
}
