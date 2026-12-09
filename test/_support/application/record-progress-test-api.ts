import {
  RecordProgressResponse,
  RecordProgressUseCase,
} from '../../../src/application/use-cases/record-progress.use-case';
import {
  GameProgress,
  validateHighScore,
  validateLevelIndex,
  validateStarRating,
  validateVariantId,
} from '../../../src/domain/progress';
import { GameStatus } from '../../../src/domain/rules/game-status';
import { InMemoryProgressRepository } from './in-memory-progress-repository';

/**
 * RecordProgressTestAPI (Layer 2 Testing API)
 *
 * Encapsulates RecordProgressUseCase (UC-004), InMemoryProgressRepository,
 * and progress data types for clean Layer 1 tests.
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
    let progress = GameProgress.initial(params.variant).withHighScore(params.bestScore);
    if (params.completedLevel !== undefined) {
      progress = progress.withCompletedLevel(params.completedLevel, params.stars ?? 0);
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
      validateVariantId(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingInvalidHighScore(raw: number): this {
    this.capturedError = undefined;
    try {
      validateHighScore(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingInvalidStarRating(raw: number): this {
    this.capturedError = undefined;
    try {
      validateStarRating(raw);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingInvalidLevelIndex(raw: number): this {
    this.capturedError = undefined;
    try {
      validateLevelIndex(raw);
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
    return this.lastResponse?.progress.bestScore;
  }

  public get responseCompletedCount(): number | undefined {
    return this.lastResponse?.progress.completedCount;
  }

  public responseStarsForLevel(level: number): number | undefined {
    return this.lastResponse?.progress.starsByLevel[level];
  }

  public storedBestScoreFor(variant: string): number | undefined {
    return this.repository.getStored(variant)?.bestScore;
  }

  public storedHasCompletedLevel(variant: string, level: number): boolean {
    return this.repository.getStored(variant)?.hasCompleted(level) ?? false;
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
        variantId: params.variant,
        status,
        score: params.score,
        level: params.level,
        stars: params.stars,
      });
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }
}
