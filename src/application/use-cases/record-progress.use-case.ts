import { GameProgress } from '../../domain/progress/game-progress';
import type { HighScore } from '../../domain/progress/high-score';
import type { LevelIndex } from '../../domain/progress/level-index';
import { StarRating } from '../../domain/progress/star-rating';
import type { VariantId } from '../../domain/progress/variant-id';
import { GameStatus } from '../../domain/rules/game-status';
import type { IProgressRepository } from '../ports/IProgressRepository';
import type { IUseCase } from '../ports/IUseCase';

export interface RecordProgressRequest {
  readonly variantId: VariantId;
  readonly status: GameStatus;
  readonly score: HighScore;
  readonly level?: LevelIndex;
  readonly stars?: StarRating;
}

export interface RecordProgressResponse {
  readonly progress: GameProgress;
  readonly isNewRecord: boolean;
  readonly saved: boolean;
  readonly persistenceError?: string;
}

/**
 * RecordProgressUseCase (Application Service - UC-004)
 *
 * Evaluates a terminal game result against stored GameProgress, preserves
 * existing records when not improved (A1), prevents defeated levels from being
 * marked completed (BR-004-3), and persists updates through IProgressRepository
 * without losing the calculated result if storage fails (E1).
 */
export class RecordProgressUseCase
  implements IUseCase<RecordProgressRequest, RecordProgressResponse>
{
  private readonly progressRepository: IProgressRepository;

  public constructor(progressRepository: IProgressRepository) {
    this.progressRepository = progressRepository;
  }

  public async execute(request: RecordProgressRequest): Promise<RecordProgressResponse> {
    if (request.status === GameStatus.PLAYING) {
      throw new Error('Cannot record progress while game is still in progress');
    }

    const existing =
      (await this.progressRepository.findByVariant(request.variantId)) ??
      GameProgress.initial(request.variantId);

    const updated = this.computeUpdatedProgress(existing, request);
    const isNewRecord = updated !== existing;

    if (!isNewRecord) {
      return Object.freeze({
        progress: existing,
        isNewRecord: false,
        saved: false,
      });
    }

    return this.persistProgress(updated);
  }

  private computeUpdatedProgress(
    existing: GameProgress,
    request: RecordProgressRequest,
  ): GameProgress {
    let next = existing.withHighScore(request.score);

    if (request.level && request.status === GameStatus.WON) {
      next = next.withCompletedLevel(request.level, request.stars ?? StarRating.zero());
    }

    return next;
  }

  private async persistProgress(updated: GameProgress): Promise<RecordProgressResponse> {
    try {
      await this.progressRepository.save(updated);
      return Object.freeze({
        progress: updated,
        isNewRecord: true,
        saved: true,
      });
    } catch (error) {
      const persistenceError =
        typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: unknown }).message)
          : String(error);

      return Object.freeze({
        progress: updated,
        isNewRecord: true,
        saved: false,
        persistenceError,
      });
    }
  }
}
