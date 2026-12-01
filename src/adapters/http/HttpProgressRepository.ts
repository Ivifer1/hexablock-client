import type { IProgressRepository } from '../../application/ports/IProgressRepository';
import { GameProgress, type VariantId } from '../../domain/progress';
import type { HttpClient } from './http-client';

interface RemoteLevelProgress {
  readonly completed: boolean;
  readonly stars: number;
  readonly bestScore: number;
}

interface RemoteProgressResponse {
  readonly gameId: string;
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, RemoteLevelProgress>>;
  readonly updatedAt: string;
}

export interface HttpProgressRepositoryConfig {
  readonly httpClient: HttpClient;
  readonly remoteGameIdMap?: Readonly<Record<string, string>>;
}

/**
 * HTTP adapter implementing IProgressRepository against /api/v1/progress/:gameId.
 */
export class HttpProgressRepository implements IProgressRepository {
  private readonly httpClient: HttpClient;
  private readonly remoteGameIdMap: Readonly<Record<string, string>>;

  public constructor(config: HttpProgressRepositoryConfig) {
    this.httpClient = config.httpClient;
    this.remoteGameIdMap = config.remoteGameIdMap ?? {};
  }

  public async findByVariant(variantId: VariantId): Promise<GameProgress | undefined> {
    const remoteGameId = this.resolveRemoteGameId(variantId);
    const response = await this.httpClient.get<RemoteProgressResponse>(
      `/api/v1/progress/${encodeURIComponent(remoteGameId)}`,
    );
    if (!response.ok || !response.data) {
      return undefined;
    }
    return this.toDomain(variantId, response.data);
  }

  public async save(progress: GameProgress): Promise<void> {
    const remoteGameId = this.resolveRemoteGameId(progress.variantId);
    const levels: Record<string, RemoteLevelProgress> = {};
    const starsRecord = progress.toStarsRecord();
    for (const [levelKey, stars] of Object.entries(starsRecord)) {
      levels[levelKey] = {
        completed: true,
        stars,
        bestScore: progress.bestScore,
      };
    }

    const response = await this.httpClient.put<RemoteProgressResponse>(
      `/api/v1/progress/${encodeURIComponent(remoteGameId)}`,
      {
        bestScore: progress.bestScore,
        levels,
      },
    );
    if (!response.ok) {
      throw new Error(`Failed to sync progress (HTTP ${response.status})`);
    }
  }

  private resolveRemoteGameId(variantId: VariantId): string {
    return this.remoteGameIdMap[variantId] ?? variantId;
  }

  private toDomain(variantId: VariantId, data: RemoteProgressResponse): GameProgress {
    let progress = GameProgress.initial(variantId);
    if (typeof data.bestScore === 'number' && data.bestScore > 0) {
      progress = progress.withHighScore(data.bestScore);
    }
    for (const [levelKey, entry] of Object.entries(data.levels ?? {})) {
      const levelNumber = Number(levelKey);
      if (entry.completed && Number.isInteger(levelNumber) && levelNumber >= 1) {
        progress = progress.withCompletedLevel(levelNumber, entry.stars);
      }
    }
    return progress;
  }
}
