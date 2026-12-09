import type { LevelSelectionItemDTO, LevelStatus } from '../../application/dtos';
import type { GameModeDescriptor } from '../../application/modes';
import type {
  ILevelCatalogProvider,
  IProgressRepository,
  LevelCatalogResult,
} from '../../application/ports';
import type { GameProgress } from '../../domain/progress';
import type { HttpClient } from './http-client';
import type { InMemoryLevelIdRegistry } from './InMemoryLevelIdRegistry';

interface RemoteLevelSummary {
  readonly id: string;
  readonly gameId: string;
  readonly order: number;
}

interface RemoteLevelsListResponse {
  readonly items: readonly RemoteLevelSummary[];
}

export interface HttpLevelCatalogProviderConfig {
  readonly httpClient: HttpClient;
  readonly fallback?: ILevelCatalogProvider;
  readonly levelIdRegistry?: InMemoryLevelIdRegistry;
  readonly progressRepository?: IProgressRepository;
}

/**
 * HTTP adapter implementing ILevelCatalogProvider against GET /api/v1/levels?gameId=...
 * Merges persisted player progress (when available) to compute COMPLETED / AVAILABLE / LOCKED
 * statuses, and falls back to an offline provider when the backend is unreachable or empty.
 */
export class HttpLevelCatalogProvider implements ILevelCatalogProvider {
  private readonly httpClient: HttpClient;
  private readonly fallback?: ILevelCatalogProvider;
  private readonly levelIdRegistry?: InMemoryLevelIdRegistry;
  private readonly progressRepository?: IProgressRepository;

  public constructor(config: HttpLevelCatalogProviderConfig) {
    this.httpClient = config.httpClient;
    this.fallback = config.fallback;
    this.levelIdRegistry = config.levelIdRegistry;
    this.progressRepository = config.progressRepository;
  }

  public async loadLevels(descriptor: GameModeDescriptor): Promise<LevelCatalogResult> {
    const remoteGameId = descriptor.remoteGameId ?? descriptor.id;
    const query = encodeURIComponent(remoteGameId);

    try {
      const response = await this.httpClient.get<RemoteLevelsListResponse>(
        `/api/v1/levels?gameId=${query}`,
      );

      if (response.ok && Array.isArray(response.data?.items) && response.data.items.length > 0) {
        const sorted = [...response.data.items].sort((a, b) => a.order - b.order);
        this.registerRemoteIds(descriptor.id, sorted);
        const progress = await this.loadProgressSafely(descriptor.id);
        return {
          ok: true,
          levels: this.mapItems(sorted, progress),
          isOffline: false,
        };
      }
    } catch {
      return this.loadOfflineFallback(descriptor);
    }

    return this.loadOfflineFallback(descriptor);
  }

  private registerRemoteIds(
    variantId: string,
    items: readonly RemoteLevelSummary[],
  ): void {
    for (const item of items) {
      if (typeof item.id === 'string' && item.id.length > 0) {
        this.levelIdRegistry?.register(variantId, item.order, item.id);
      }
    }
  }

  private async loadProgressSafely(variantId: string): Promise<GameProgress | undefined> {
    if (!this.progressRepository) {
      return undefined;
    }
    try {
      return await this.progressRepository.findByVariant(variantId);
    } catch {
      return undefined;
    }
  }

  private mapItems(
    sorted: readonly RemoteLevelSummary[],
    progress: GameProgress | undefined,
  ): readonly LevelSelectionItemDTO[] {
    let previousCompleted = true;
    const savedBest = progress && progress.bestScore > 0 ? progress.bestScore : null;
    return sorted.map((item) => {
      const isCompleted = progress?.hasCompleted(item.order) ?? false;
      const status = this.resolveStatus(isCompleted, previousCompleted);
      previousCompleted = isCompleted;
      return {
        levelNumber: item.order,
        status,
        stars: isCompleted ? (progress?.starsFor(item.order) ?? 0) : 0,
        bestScore: isCompleted ? savedBest : null,
      };
    });
  }

  private resolveStatus(isCompleted: boolean, previousCompleted: boolean): LevelStatus {
    if (isCompleted) {
      return 'COMPLETED';
    }
    return previousCompleted ? 'AVAILABLE' : 'LOCKED';
  }

  private async loadOfflineFallback(descriptor: GameModeDescriptor): Promise<LevelCatalogResult> {
    if (!this.fallback) {
      return { ok: false };
    }
    const result = await this.fallback.loadLevels(descriptor);
    if (!result.ok) {
      return { ok: false };
    }
    return {
      ok: true,
      levels: result.levels,
      isOffline: true,
    };
  }
}
