import type { IVariantLevelSource } from '../../application/ports';
import type { HttpClient } from './http-client';
import type { InMemoryLevelIdRegistry } from './InMemoryLevelIdRegistry';
import type { RemoteLevelPayload } from './sort-level.mapper';

interface RemoteLevelsListResponse {
  readonly items?: readonly RemoteLevelPayload[];
}

export interface HttpVariantLevelSourceConfig<TLevelConfig> {
  readonly httpClient: HttpClient;
  readonly variantId: string;
  readonly remoteGameId: string;
  readonly mapRemoteLevel: (raw: RemoteLevelPayload) => TLevelConfig | null;
  readonly fallback: IVariantLevelSource<TLevelConfig>;
  readonly levelIdRegistry?: InMemoryLevelIdRegistry;
}

/**
 * Generic HTTP adapter implementing IVariantLevelSource<TLevelConfig>.
 * Fetches GET /api/v1/levels?gameId=..., maps each level via an injected
 * pure strategy mapper, registers order <-> levelId mappings, and falls
 * back transparently to the local source if the backend is unavailable or empty.
 */
export class HttpVariantLevelSource<TLevelConfig>
  implements IVariantLevelSource<TLevelConfig>
{
  private readonly httpClient: HttpClient;
  private readonly variantId: string;
  private readonly remoteGameId: string;
  private readonly mapRemoteLevel: (raw: RemoteLevelPayload) => TLevelConfig | null;
  private readonly fallback: IVariantLevelSource<TLevelConfig>;
  private readonly levelIdRegistry?: InMemoryLevelIdRegistry;

  private cachedByOrder: Map<number, TLevelConfig> | null = null;
  private cachedSortedOrders: number[] = [];

  public constructor(config: HttpVariantLevelSourceConfig<TLevelConfig>) {
    this.httpClient = config.httpClient;
    this.variantId = config.variantId;
    this.remoteGameId = config.remoteGameId;
    this.mapRemoteLevel = config.mapRemoteLevel;
    this.fallback = config.fallback;
    this.levelIdRegistry = config.levelIdRegistry;
  }

  public async loadLevel(levelNumber: number): Promise<TLevelConfig> {
    const levels = await this.ensureLoaded();
    if (levels && levels.size > 0) {
      const exact = levels.get(levelNumber);
      if (exact) {
        return exact;
      }
      const firstOrder = this.cachedSortedOrders[0];
      if (firstOrder !== undefined) {
        const first = levels.get(firstOrder);
        if (first) {
          return first;
        }
      }
    }
    return this.fallback.loadLevel(levelNumber);
  }

  public async getTotalLevels(): Promise<number> {
    const levels = await this.ensureLoaded();
    if (levels && levels.size > 0) {
      return levels.size;
    }
    return this.fallback.getTotalLevels();
  }

  private async ensureLoaded(): Promise<Map<number, TLevelConfig> | null> {
    if (this.cachedByOrder !== null) {
      return this.cachedByOrder;
    }

    const items = await this.fetchRemoteItems();
    if (!items) {
      return null;
    }

    const byOrder = this.indexMappedLevels(items);
    if (byOrder.size === 0) {
      return null;
    }

    this.cachedByOrder = byOrder;
    this.cachedSortedOrders = [...byOrder.keys()].sort((a, b) => a - b);
    return this.cachedByOrder;
  }

  private async fetchRemoteItems(): Promise<readonly RemoteLevelPayload[] | null> {
    try {
      const query = encodeURIComponent(this.remoteGameId);
      const response = await this.httpClient.get<RemoteLevelsListResponse>(
        `/api/v1/levels?gameId=${query}`,
      );
      if (!response.ok || !Array.isArray(response.data?.items) || response.data.items.length === 0) {
        return null;
      }
      return response.data.items;
    } catch {
      return null;
    }
  }

  private indexMappedLevels(items: readonly RemoteLevelPayload[]): Map<number, TLevelConfig> {
    const byOrder = new Map<number, TLevelConfig>();
    for (const item of items) {
      this.registerMappedItem(byOrder, item);
    }
    return byOrder;
  }

  private registerMappedItem(
    byOrder: Map<number, TLevelConfig>,
    item: RemoteLevelPayload,
  ): void {
    const order = item.order;
    if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
      return;
    }
    const mapped = this.mapRemoteLevel(item);
    if (!mapped) {
      return;
    }
    byOrder.set(order, mapped);
    if (typeof item.id === 'string' && item.id.length > 0) {
      this.levelIdRegistry?.register(this.variantId, order, item.id);
    }
  }
}
