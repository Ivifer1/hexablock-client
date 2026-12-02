/**
 * HighScore (Data Type)
 *
 * Non-negative integer score used for progress tracking (UC-004).
 */
export type HighScore = number;

export function validateHighScore(value: number): HighScore {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`HighScore must be a non-negative integer (>= 0). Received: ${value}`);
  }
  return value;
}
