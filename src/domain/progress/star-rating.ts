/**
 * StarRating (Data Type)
 *
 * Level completion rating between 0 and 3 stars (UC-004).
 */
export const MIN_STARS = 0;
export const MAX_STARS = 3;

export type StarRating = number;

export function validateStarRating(value: number): StarRating {
  if (!Number.isInteger(value) || value < MIN_STARS || value > MAX_STARS) {
    throw new Error(
      `StarRating must be an integer between ${MIN_STARS} and ${MAX_STARS}. Received: ${value}`,
    );
  }
  return value;
}
