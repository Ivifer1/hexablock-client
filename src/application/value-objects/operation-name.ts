/**
 * OperationName (Value Object - DDD)
 *
 * Semantic identifier for an application use case execution used by
 * cross-cutting AOP aspects (logging, timing, error reporting).
 *
 * Invariants:
 * - value must be a non-empty, non-whitespace string.
 * - Immutable after construction (Object.freeze).
 */
export class OperationName {
  public readonly value: string;

  private constructor(value: string) {
    this.value = value;
    Object.freeze(this);
  }

  public static of(value: string): OperationName {
    const normalized = value.trim();
    if (normalized.length === 0) {
      throw new Error('OperationName must not be empty');
    }
    return new OperationName(normalized);
  }

  public equals(other: OperationName | null | undefined): boolean {
    if (!other) return false;
    return this.value === other.value;
  }

  public toString(): string {
    return this.value;
  }
}
