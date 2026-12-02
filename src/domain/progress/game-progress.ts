import { validateHighScore, type HighScore } from './high-score';
import { validateLevelIndex, type LevelIndex } from './level-index';
import { validateStarRating, type StarRating } from './star-rating';
import { validateVariantId, type VariantId } from './variant-id';

/**
 * GameProgress
 *
 * Persistent per-variant progress record identified by VariantId, protecting monotonic
 * HighScore and per-level StarRating rules across game sessions (UC-004, FR-026).
 *
 * Rules:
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
    return new GameProgress(validateVariantId(variantId), 0, new Map<number, StarRating>());
  }

  /**
   * Returns an updated GameProgress if candidateScore improves bestScore;
   * otherwise returns this unchanged.
   */
  public withHighScore(candidateScore: HighScore): GameProgress {
    const validated = validateHighScore(candidateScore);
    if (validated <= this.bestScore) {
      return this;
    }
    return new GameProgress(this.variantId, validated, this.starsByLevel);
  }

  /**
   * Records a completed level and its star rating. Existing levels retain
   * the higher of the stored and candidate StarRating.
   */
  public withCompletedLevel(level: LevelIndex, stars: StarRating): GameProgress {
    const validatedLevel = validateLevelIndex(level);
    const validatedStars = validateStarRating(stars);
    const existingStars = this.starsByLevel.get(validatedLevel);
    if (existingStars !== undefined && validatedStars <= existingStars) {
      return this;
    }

    const updated = new Map<number, StarRating>(this.starsByLevel);
    updated.set(validatedLevel, validatedStars);
    return new GameProgress(this.variantId, this.bestScore, updated);
  }

  public hasCompleted(level: LevelIndex): boolean {
    return this.starsByLevel.has(validateLevelIndex(level));
  }

  public starsFor(level: LevelIndex): StarRating | undefined {
    return this.starsByLevel.get(validateLevelIndex(level));
  }

  public get completedLevels(): readonly LevelIndex[] {
    const sorted = Array.from(this.starsByLevel.keys()).sort((a, b) => a - b);
    return Object.freeze(sorted);
  }

  public get completedCount(): number {
    return this.starsByLevel.size;
  }

  public toStarsRecord(): Readonly<Record<number, StarRating>> {
    const record: Record<number, StarRating> = {};
    for (const [level, stars] of this.starsByLevel.entries()) {
      record[level] = stars;
    }
    return Object.freeze(record);
  }
}
