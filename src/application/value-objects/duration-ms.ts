/**
 * DurationMs (Value Object - DDD)
 *
 * Represents a non-negative elapsed duration in milliseconds measured by
 * an injectable IClockPort inside AOP timing decorators.
 *
 * Invariants:
 * - milliseconds must be a finite non-negative number (>= 0).
 * - Immutable after construction (Object.freeze).
 */
export class DurationMs {
  public readonly milliseconds: number;

  private constructor(milliseconds: number) {
    this.milliseconds = milliseconds;
    Object.freeze(this);
  }

  public static of(milliseconds: number): DurationMs {
    if (!Number.isFinite(milliseconds) || milliseconds < 0) {
      throw new Error(
        `DurationMs must be a finite non-negative number (>= 0). Received: ${milliseconds}`,
      );
    }
    return new DurationMs(milliseconds);
  }

  /**
   * Computes elapsed duration between two clock readings, clamping negative
   * clock drift to 0 ms.
   */
  public static between(startMillis: number, endMillis: number): DurationMs {
    if (!Number.isFinite(startMillis) || !Number.isFinite(endMillis)) {
      throw new Error('Clock timestamps must be finite numbers');
    }
    const elapsed = Math.max(0, endMillis - startMillis);
    return new DurationMs(elapsed);
  }

  public equals(other: DurationMs | null | undefined): boolean {
    if (!other) return false;
    return this.milliseconds === other.milliseconds;
  }

  public toString(): string {
    return `${this.milliseconds}ms`;
  }
}
