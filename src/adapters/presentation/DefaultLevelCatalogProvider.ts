import type { GameModeDescriptor } from '../../application/modes';
import type {
  ILevelCatalogProvider,
  IProgressRepository,
  LevelCatalogResult,
} from '../../application/ports';
import type { LevelSelectionItemDTO, LevelStatus } from '../../application/dtos';
import type { GameProgress } from '../../domain/progress';

export class DefaultLevelCatalogProvider implements ILevelCatalogProvider {
  public constructor(
    private readonly fixtures: Readonly<Record<string, readonly LevelSelectionItemDTO[]>> = {},
    private readonly isOffline = false,
    private readonly progressRepository?: IProgressRepository,
  ) {}

  public loadLevels(
    descriptor: GameModeDescriptor,
  ): LevelCatalogResult | Promise<LevelCatalogResult> {
    if (Object.prototype.hasOwnProperty.call(this.fixtures, descriptor.id)) {
      return {
        ok: true,
        levels: this.fixtures[descriptor.id],
        isOffline: this.isOffline,
      };
    }

    if (!this.progressRepository) {
      return {
        ok: true,
        levels: this.buildLevels(descriptor, undefined),
        isOffline: this.isOffline,
      };
    }

    return this.loadLevelsWithProgress(descriptor, this.progressRepository);
  }

  private async loadLevelsWithProgress(
    descriptor: GameModeDescriptor,
    repository: IProgressRepository,
  ): Promise<LevelCatalogResult> {
    let progress: GameProgress | undefined;
    try {
      progress = await repository.findByVariant(descriptor.id);
    } catch {
      progress = undefined;
    }

    return {
      ok: true,
      levels: this.buildLevels(descriptor, progress),
      isOffline: this.isOffline,
    };
  }

  private buildLevels(
    descriptor: GameModeDescriptor,
    progress: GameProgress | undefined,
  ): readonly LevelSelectionItemDTO[] {
    const total = Math.max(0, descriptor.totalLevels ?? 0);
    const savedBest = progress && progress.bestScore > 0 ? progress.bestScore : null;
    const levels: LevelSelectionItemDTO[] = [];
    let previousCompleted = true;

    for (let index = 1; index <= total; index += 1) {
      const isCompleted = progress?.hasCompleted(index) ?? false;
      levels.push(this.buildLevelItem(index, isCompleted, previousCompleted, progress, savedBest));
      previousCompleted = isCompleted;
    }

    return levels;
  }

  private buildLevelItem(
    levelNumber: number,
    isCompleted: boolean,
    previousCompleted: boolean,
    progress: GameProgress | undefined,
    savedBest: number | null,
  ): LevelSelectionItemDTO {
    const status: LevelStatus = isCompleted
      ? 'COMPLETED'
      : previousCompleted
        ? 'AVAILABLE'
        : 'LOCKED';
    return {
      levelNumber,
      status,
      stars: isCompleted ? (progress?.starsFor(levelNumber) ?? 0) : 0,
      bestScore: isCompleted ? savedBest : null,
    };
  }
}
