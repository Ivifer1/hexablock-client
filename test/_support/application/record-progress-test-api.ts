import {
  RecordProgressResponse,
  RecordProgressUseCase,
} from '../../../src/application/use-cases/record-progress.use-case';
import { GameProgress } from '../../../src/application/value-objects/game-progress';
import { HighScore } from '../../../src/application/value-objects/high-score';
import { LevelIndex } from '../../../src/application/value-objects/level-index';
import { StarRating } from '../../../src/application/value-objects/star-rating';
import { VariantId } from '../../../src/application/value-objects/variant-id';
import { GameStatus } from '../../../src/domain/rules/game-status';
import { InMemoryProgressRepository } from './in-memory-progress-repository';

/**
 * RecordProgressTestAPI (Layer 2 Testing API)
 *
 * Encapsulates RecordProgressUseCase (UC-004), InMemoryProgressRepository,
 * and application progress Value Objects for clean Layer 1 tests.
 */
export class RecordProgressTestAPI {
  private readonly repository = new InMemoryProgressRepository();
  private readonly useCase = new RecordProgressUseCase(this.repository);
  private lastResponse?: RecordProgressResponse;
  private capturedError?: Error;

  private constructor() {}

  public static create(): RecordProgressTestAPI {
    return new RecordProgressTestAPI();
  }

  public givenExistingProgress(params: {
    variant: string;
    bestScore: number;
    completedLevel?: number;
    stars?: number;
  }): this {
    let progress = GameProgress.initial(VariantId.of(params.variant)).withHighScore(
      HighScore.of(params.bestScore),
    );
    if (params.completedLevel !== undefined) {
      progress = progress.withCompletedLevel(
        LevelIndex.of(params.completedLevel),
        StarRating.of(params.stars ?? 0),
      );
    }
    this.repository.seed(progress);
    return this;
  }

  public givenRepositoryUnavailableOnSave(): this {
    this.repository.armSaveFailure();
    return this;
  }

  public whenCreatingInvalidVariantId(raw: string): this {
    this.capturedError = undefined;
    try {
      VariantId.of(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingInvalidHighScore(raw: number): this {
    this.capturedError = undefined;
    try {
      HighScore.of(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingInvalidStarRating(raw: number): this {
    this.capturedError = undefined;
    try {
      StarRating.of(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingInvalidLevelIndex(raw: number): this {
    this.capturedError = undefined;
    try {
      LevelIndex.of(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public async whenRecordingVictory(params: {
    variant: string;
    score: number;
    level?: number;
    stars?: number;
  }): Promise<this> {
    return this.executeRecord(GameStatus.WON, params);
  }

  public async whenRecordingDefeat(params: {
    variant: string;
    score: number;
    level?: number;
  }): Promise<this> {
    return this.executeRecord(GameStatus.LOST, params);
  }

  public async whenRecordingActiveGame(variant: string, score: number): Promise<this> {
    return this.executeRecord(GameStatus.PLAYING, { variant, score });
  }

  public get isNewRecord(): boolean | undefined {
    return this.lastResponse?.isNewRecord;
  }

  public get wasSaved(): boolean | undefined {
    return this.lastResponse?.saved;
  }

  public get persistenceError(): string | undefined {
    return this.lastResponse?.persistenceError;
  }

  public get responseBestScore(): number | undefined {
    return this.lastResponse?.progress.bestScore.value;
  }

  public get responseCompletedCount(): number | undefined {
    return this.lastResponse?.progress.completedCount;
  }

  public responseStarsForLevel(level: number): number | undefined {
    return this.lastResponse?.progress.starsFor(LevelIndex.of(level))?.value;
  }

  public storedBestScoreFor(variant: string): number | undefined {
    return this.repository.getStored(VariantId.of(variant))?.bestScore.value;
  }

  public storedHasCompletedLevel(variant: string, level: number): boolean {
    return (
      this.repository
        .getStored(VariantId.of(variant))
        ?.hasCompleted(LevelIndex.of(level)) ?? false
    );
  }

  public get repositoryWriteCount(): number {
    return this.repository.saveCount;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  private async executeRecord(
    status: GameStatus,
    params: { variant: string; score: number; level?: number; stars?: number },
  ): Promise<this> {
    this.capturedError = undefined;
    this.lastResponse = undefined;
    try {
      this.lastResponse = await this.useCase.execute({
        variantId: VariantId.of(params.variant),
        status,
        score: HighScore.of(params.score),
        level: params.level !== undefined ? LevelIndex.of(params.level) : undefined,
        stars: params.stars !== undefined ? StarRating.of(params.stars) : undefined,
      });
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }
}
