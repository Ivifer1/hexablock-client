import type { LevelSelectionItemDTO } from '../../application/dtos';
import type { GameModeDescriptor } from '../../application/modes';
import type { ILevelCatalogProvider, LevelCatalogResult } from '../../application/ports';
import type { HttpClient } from './http-client';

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
}

/**
 * HTTP adapter implementing ILevelCatalogProvider against GET /api/v1/levels?gameId=...
 * Falls back to an offline provider when the backend is unreachable.
 */
export class HttpLevelCatalogProvider implements ILevelCatalogProvider {
  private readonly httpClient: HttpClient;
  private readonly fallback?: ILevelCatalogProvider;

  public constructor(config: HttpLevelCatalogProviderConfig) {
    this.httpClient = config.httpClient;
    this.fallback = config.fallback;
  }

  public async loadLevels(descriptor: GameModeDescriptor): Promise<LevelCatalogResult> {
    const remoteGameId = descriptor.remoteGameId ?? descriptor.id;
    const query = encodeURIComponent(remoteGameId);

    try {
      const response = await this.httpClient.get<RemoteLevelsListResponse>(
        `/api/v1/levels?gameId=${query}`,
      );

      if (response.ok && Array.isArray(response.data?.items)) {
        return {
          ok: true,
          levels: this.mapItems(response.data.items),
          isOffline: false,
        };
      }
    } catch {
      return this.loadOfflineFallback(descriptor);
    }

    return this.loadOfflineFallback(descriptor);
  }

  private mapItems(items: readonly RemoteLevelSummary[]): readonly LevelSelectionItemDTO[] {
    const sorted = [...items].sort((a, b) => a.order - b.order);
    return sorted.map((item, index) => ({
      levelNumber: item.order,
      status: index === 0 ? 'AVAILABLE' : 'LOCKED',
      stars: 0,
      bestScore: null,
    }));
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
