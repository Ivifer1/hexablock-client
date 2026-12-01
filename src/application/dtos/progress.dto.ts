/**
 * GameProgressDTO (Application DTO)
 *
 * Plain data transfer representation of a player's progress for a game variant,
 * safe to cross application and infrastructure boundaries.
 */
export interface GameProgressDTO {
  readonly variantId: string;
  readonly bestScore: number;
  readonly completedLevels: readonly number[];
  readonly starsByLevel: Readonly<Record<number, number>>;
  readonly completedCount: number;
}
