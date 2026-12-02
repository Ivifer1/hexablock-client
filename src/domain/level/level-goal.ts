/**
 * LevelGoal (Data Type)
 *
 * Represents a single objective required to win a level (e.g. clear N stacks,
 * cover the figure, reach target score).
 */
export interface LevelGoal {
  readonly type: string;
  readonly targetCount: number;
}

export function createLevelGoal(type: string, targetCount: number): LevelGoal {
  const normalized = type.trim();
  if (normalized.length === 0) {
    throw new Error('LevelGoal type must not be empty');
  }
  if (!Number.isInteger(targetCount) || targetCount < 1) {
    throw new Error(
      `LevelGoal targetCount must be a positive integer (>= 1). Received: ${targetCount}`,
    );
  }
  return Object.freeze({ type: normalized, targetCount });
}

export function levelGoalEquals(
  a: LevelGoal | null | undefined,
  b: LevelGoal | null | undefined,
): boolean {
  if (!a || !b) return false;
  return a.type === b.type && a.targetCount === b.targetCount;
}
