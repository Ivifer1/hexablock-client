/**
 * LevelIndex (Data Type)
 *
 * 1-based positive integer level identifier in level-based variants (UC-004).
 */
export type LevelIndex = number;

export function validateLevelIndex(value: number): LevelIndex {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`LevelIndex must be a positive integer (>= 1). Received: ${value}`);
  }
  return value;
}
