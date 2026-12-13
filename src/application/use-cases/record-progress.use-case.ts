import { GameProgress } from '../../domain/progress/game-progress';
import { GameStatus } from '../../domain/rules/game-status';
import type { GameProgressDTO } from '../dtos/progress.dto';
import type { IProgressRepository } from '../ports/IProgressRepository';
import type { IUseCase } from '../ports/IUseCase';

export interface RecordProgressRequest {
  readonly variantId: string;
  readonly status: GameStatus;
  readonly score: number;
  readonly level?: number;
  readonly stars?: number;
  readonly isCheckpoint?: boolean;
}

export interface RecordProgressResponse {
  readonly progress: GameProgressDTO;
  readonly isNewRecord: boolean;
  readonly saved: boolean;
  readonly persistenceError?: string;
}

function toGameProgressDTO(progress: GameProgress): GameProgressDTO {
  return Object.freeze({
    variantId: progress.variantId,
    bestScore: progress.bestScore,
    completedLevels: progress.completedLevels,
    starsByLevel: progress.toStarsRecord(),
    completedCount: progress.completedCount,
  });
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
    if (request.status === GameStatus.PLAYING && (!request.isCheckpoint || request.level !== undefined)) {
      throw new Error('Cannot record progress while game is still in progress');
    }

    const existing =
      (await this.progressRepository.findByVariant(request.variantId)) ??
      GameProgress.initial(request.variantId);

    const updated = this.computeUpdatedProgress(existing, request);
    const isNewRecord = updated !== existing;

    if (!isNewRecord) {
      return Object.freeze({
        progress: toGameProgressDTO(existing),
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

    if (request.level !== undefined && request.status === GameStatus.WON) {
      next = next.withCompletedLevel(request.level, request.stars ?? 0);
    }

    return next;
  }

  private async persistProgress(updated: GameProgress): Promise<RecordProgressResponse> {
    const progress = toGameProgressDTO(updated);
    try {
      await this.progressRepository.save(updated);
      return Object.freeze({
        progress,
        isNewRecord: true,
        saved: true,
      });
    } catch (error) {
      const persistenceError =
        typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: unknown }).message)
          : String(error);

      return Object.freeze({
        progress,
        isNewRecord: true,
        saved: false,
        persistenceError,
      });
    }
  }
}
