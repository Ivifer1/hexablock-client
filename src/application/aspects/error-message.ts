/**
 * Safely converts an unknown thrown value into a readable message string
 * without using `instanceof` (prohibited by ESLint purity rules in inner layers).
 */
export function formatErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}
