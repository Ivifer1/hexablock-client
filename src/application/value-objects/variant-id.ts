/**
 * VariantId (Value Object - DDD)
 *
 * Represents a non-empty, variant-agnostic identifier for any registered game mode.
 *
 * Invariants:
 * - value must be a non-empty, non-whitespace string.
 * - Immutable after construction (Object.freeze).
 */
export class VariantId {
  public readonly value: string;

  private constructor(value: string) {
    this.value = value;
    Object.freeze(this);
  }

  public static of(value: string): VariantId {
    const normalized = value.trim();
    if (normalized.length === 0) {
      throw new Error('VariantId must not be empty');
    }
    return new VariantId(normalized);
  }

  public equals(other: VariantId | null | undefined): boolean {
    if (!other) return false;
    return this.value === other.value;
  }

  public toString(): string {
    return this.value;
  }
}
