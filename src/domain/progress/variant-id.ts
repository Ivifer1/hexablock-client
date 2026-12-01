/**
 * VariantId (Data Type)
 *
 * Non-empty, variant-agnostic identifier for any registered game mode.
 */
export type VariantId = string;

export function validateVariantId(value: string): VariantId {
  const normalized = value.trim();
  if (normalized.length === 0) {
    throw new Error('VariantId must not be empty');
  }
  return normalized;
}
