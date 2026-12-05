import type { IProgressRepository } from '../../application/ports/IProgressRepository';
import { GameProgress, type VariantId } from '../../domain/progress';
import type { HttpClient } from './http-client';
import type { InMemoryLevelIdRegistry } from './InMemoryLevelIdRegistry';

interface RemoteLevelProgress {
  readonly completed: boolean;
  readonly stars: number;
  readonly bestScore: number;
}

interface RemoteProgressResponse {
  readonly gameId: string;
  readonly bestScore: number | null;
  readonly levels: Readonly<Record<string, RemoteLevelProgress>>;
  readonly updatedAt: string | null;
}

export interface HttpProgressRepositoryConfig {
  readonly httpClient: HttpClient;
  readonly remoteGameIdMap?: Readonly<Record<string, string>>;
  readonly levelBasedVariants?: ReadonlySet<string>;
  readonly maxStarsByVariant?: Readonly<Record<string, number>>;
  readonly levelIdRegistry?: InMemoryLevelIdRegistry;
}

/**
 * HTTP adapter implementing IProgressRepository against /api/v1/progress/:gameId.
 * Aligns payload shape with backend ProgressModel:
 * - Score-based variants send { bestScore: number, levels: {} }.
 * - Level-based variants send { bestScore: null, levels: { [remoteLevelId]: ... } }
 *   with stars clamped to each variant's maxStars (0 for Sort, 3 for Fit).
 */
export class HttpProgressRepository implements IProgressRepository {
  private readonly httpClient: HttpClient;
  private readonly remoteGameIdMap: Readonly<Record<string, string>>;
  private readonly levelBasedVariants: ReadonlySet<string>;
  private readonly maxStarsByVariant: Readonly<Record<string, number>>;
  private readonly levelIdRegistry?: InMemoryLevelIdRegistry;

  public constructor(config: HttpProgressRepositoryConfig) {
    this.httpClient = config.httpClient;
    this.remoteGameIdMap = config.remoteGameIdMap ?? {};
    this.levelBasedVariants = config.levelBasedVariants ?? new Set<string>();
    this.maxStarsByVariant = config.maxStarsByVariant ?? {};
    this.levelIdRegistry = config.levelIdRegistry;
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
    const isLevelBased = this.levelBasedVariants.has(progress.variantId);
    const maxStars = this.maxStarsByVariant[progress.variantId] ?? 3;
    const levels: Record<string, RemoteLevelProgress> = {};

    if (isLevelBased) {
      const starsRecord = progress.toStarsRecord();
      for (const [levelKey, stars] of Object.entries(starsRecord)) {
        const levelNumber = Number(levelKey);
        const remoteLevelId =
          this.levelIdRegistry?.resolveRemoteId(progress.variantId, levelNumber) ?? levelKey;
        levels[remoteLevelId] = {
          completed: true,
          stars: Math.max(0, Math.min(maxStars, stars)),
          bestScore: progress.bestScore,
        };
      }
    }

    const response = await this.httpClient.put<RemoteProgressResponse>(
      `/api/v1/progress/${encodeURIComponent(remoteGameId)}`,
      {
        bestScore: isLevelBased ? null : progress.bestScore,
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
      const levelNumber = this.resolveLevelNumber(variantId, levelKey);
      if (entry.completed && levelNumber !== undefined) {
        progress = progress.withCompletedLevel(levelNumber, entry.stars);
      }
      if (typeof entry.bestScore === 'number' && entry.bestScore > progress.bestScore) {
        progress = progress.withHighScore(entry.bestScore);
      }
    }
    return progress;
  }

  private resolveLevelNumber(variantId: VariantId, remoteKey: string): number | undefined {
    if (this.levelIdRegistry) {
      return this.levelIdRegistry.resolveLevelNumber(variantId, remoteKey);
    }
    const numeric = Number(remoteKey);
    return Number.isInteger(numeric) && numeric >= 1 ? numeric : undefined;
  }
}
