import { HighScore } from './high-score';
import { LevelIndex } from './level-index';
import { StarRating } from './star-rating';
import type { VariantId } from './variant-id';

/**
 * GameProgress (Value Object - DDD)
 *
 * Immutable snapshot of a player's accumulated progress for a single variant:
 * best score, completed levels, and best star ratings per level (UC-004).
 *
 * Invariants:
 * - HighScore only increases (never regresses).
 * - StarRating for any level only increases (never regresses).
 * - Completed levels are stored uniquely and in ascending order.
 */
export class GameProgress {
  public readonly variantId: VariantId;
  public readonly bestScore: HighScore;
  private readonly starsByLevel: ReadonlyMap<number, StarRating>;

  private constructor(
    variantId: VariantId,
    bestScore: HighScore,
    starsByLevel: ReadonlyMap<number, StarRating>,
  ) {
    this.variantId = variantId;
    this.bestScore = bestScore;
    this.starsByLevel = new Map<number, StarRating>(starsByLevel);
    Object.freeze(this);
  }

  public static initial(variantId: VariantId): GameProgress {
    return new GameProgress(variantId, HighScore.zero(), new Map<number, StarRating>());
  }

  /**
   * Returns an updated GameProgress if candidateScore improves bestScore;
   * otherwise returns this unchanged.
   */
  public withHighScore(candidateScore: HighScore): GameProgress {
    if (!candidateScore.isGreaterThan(this.bestScore)) {
      return this;
    }
    return new GameProgress(this.variantId, candidateScore, this.starsByLevel);
  }

  /**
   * Records a completed level and its star rating. Existing levels retain
   * the higher of the stored and candidate StarRating.
   */
  public withCompletedLevel(level: LevelIndex, stars: StarRating): GameProgress {
    const existingStars = this.starsByLevel.get(level.value);
    if (existingStars && !stars.isBetterThan(existingStars)) {
      return this;
    }

    const updated = new Map<number, StarRating>(this.starsByLevel);
    updated.set(level.value, stars);
    return new GameProgress(this.variantId, this.bestScore, updated);
  }

  public hasCompleted(level: LevelIndex): boolean {
    return this.starsByLevel.has(level.value);
  }

  public starsFor(level: LevelIndex): StarRating | undefined {
    return this.starsByLevel.get(level.value);
  }

  public get completedLevels(): readonly LevelIndex[] {
    const sorted = Array.from(this.starsByLevel.keys())
      .sort((a, b) => a - b)
      .map((n) => LevelIndex.of(n));
    return Object.freeze(sorted);
  }

  public get completedCount(): number {
    return this.starsByLevel.size;
  }
}
