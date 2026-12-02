/**
 * UndoLimit (Undo Capacity Policy)
 *
 * Represents the immutable undo capacity policy for a game session
 * (e.g. unlimited for puzzle modes, single-move for merge modes, or disabled).
 *
 * Invariants:
 * - maxSteps must be a non-negative integer (>= 0) or Infinity.
 * - Immutable after construction (Object.freeze).
 */
export class UndoLimit {
  public readonly maxSteps: number;

  private constructor(maxSteps: number) {
    this.maxSteps = maxSteps;
    Object.freeze(this);
  }

  /**
   * Creates an unlimited undo policy (e.g. UC-003 BR-003-2).
   */
  public static unlimited(): UndoLimit {
    return new UndoLimit(Number.POSITIVE_INFINITY);
  }

  /**
   * Creates a single-move undo policy (e.g. UC-003 BR-003-3).
   */
  public static singleMove(): UndoLimit {
    return new UndoLimit(1);
  }

  /**
   * Creates a policy that disables undo completely.
   */
  public static disabled(): UndoLimit {
    return new UndoLimit(0);
  }

  /**
   * Creates a custom UndoLimit with the specified non-negative integer capacity
   * or Infinity.
   */
  public static of(maxSteps: number): UndoLimit {
    const isUnlimited = maxSteps === Number.POSITIVE_INFINITY;
    const isValidFinite = Number.isInteger(maxSteps) && maxSteps >= 0;

    if (!isUnlimited && !isValidFinite) {
      throw new Error(
        `UndoLimit must be a non-negative integer or Infinity. Received: ${maxSteps}`,
      );
    }

    return new UndoLimit(maxSteps);
  }

  public isDisabled(): boolean {
    return this.maxSteps === 0;
  }

  public isUnlimited(): boolean {
    return this.maxSteps === Number.POSITIVE_INFINITY;
  }

  public exceedsCapacity(entryCount: number): boolean {
    return !this.isUnlimited() && entryCount > this.maxSteps;
  }

  public equals(other: UndoLimit | null | undefined): boolean {
    if (!other) return false;
    return this.maxSteps === other.maxSteps;
  }

  public toString(): string {
    return this.isUnlimited() ? 'UndoLimit(unlimited)' : `UndoLimit(${this.maxSteps})`;
  }
}
