import type { LeaderboardEntryDTO, ScoreSubmissionResultDTO } from '../../application/dtos';
import type {
  ILeaderboardGateway,
  LeaderboardQueryInput,
  LeaderboardQueryResult,
  SubmitScoreInput,
} from '../../application/ports';
import type { HttpClient } from './http-client';
import type { InMemoryLevelIdRegistry } from './InMemoryLevelIdRegistry';

interface RemoteLeaderboardEntry {
  readonly rank: number;
  readonly username: string;
  readonly score: number;
  readonly achievedAt: string;
}

interface RemoteLeaderboardResponse {
  readonly gameId: string;
  readonly levelId?: string;
  readonly entries: readonly RemoteLeaderboardEntry[];
}

interface RemoteScoreResponse {
  readonly gameId: string;
  readonly levelId?: string;
  readonly score: number;
  readonly personalBest: boolean;
}

export interface HttpLeaderboardGatewayConfig {
  readonly httpClient: HttpClient;
  readonly remoteGameIdMap?: Readonly<Record<string, string>>;
  readonly levelBasedVariants?: ReadonlySet<string>;
  readonly levelIdRegistry?: InMemoryLevelIdRegistry;
  readonly defaultLimit?: number;
}

const DEFAULT_LIMIT = 20;

/**
 * HTTP adapter implementing ILeaderboardGateway against:
 * - GET  /api/v1/leaderboard/:gameId?limit=...(&levelId=...)
 * - POST /api/v1/scores
 */
export class HttpLeaderboardGateway implements ILeaderboardGateway {
  private readonly httpClient: HttpClient;
  private readonly remoteGameIdMap: Readonly<Record<string, string>>;
  private readonly levelBasedVariants: ReadonlySet<string>;
  private readonly levelIdRegistry?: InMemoryLevelIdRegistry;
  private readonly defaultLimit: number;

  public constructor(config: HttpLeaderboardGatewayConfig) {
    this.httpClient = config.httpClient;
    this.remoteGameIdMap = config.remoteGameIdMap ?? {};
    this.levelBasedVariants = config.levelBasedVariants ?? new Set<string>();
    this.levelIdRegistry = config.levelIdRegistry;
    this.defaultLimit = config.defaultLimit ?? DEFAULT_LIMIT;
  }

  public async fetchTop(input: LeaderboardQueryInput): Promise<LeaderboardQueryResult> {
    const path = this.buildQueryPath(input);
    if (!path) {
      return { status: 'UNAVAILABLE', entries: [] };
    }

    try {
      const response = await this.httpClient.get<RemoteLeaderboardResponse>(path);
      return this.mapQueryResponse(response.ok, response.status, response.data);
    } catch {
      return { status: 'ERROR', entries: [] };
    }
  }

  public async submitScore(input: SubmitScoreInput): Promise<ScoreSubmissionResultDTO | null> {
    if (!Number.isFinite(input.score) || input.score < 0) {
      return null;
    }

    const payload = this.buildSubmitPayload(input);
    if (!payload) {
      return null;
    }

    try {
      const response = await this.httpClient.post<RemoteScoreResponse>('/api/v1/scores', payload);
      if (!response.ok || !response.data) {
        return null;
      }
      return {
        gameId: input.gameId,
        score: response.data.score,
        personalBest: response.data.personalBest,
      };
    } catch {
      return null;
    }
  }

  private buildQueryPath(input: LeaderboardQueryInput): string | null {
    const remoteGameId = this.resolveRemoteGameId(input.gameId);
    const limit = this.clampLimit(input.limit ?? this.defaultLimit);
    const params: string[] = [`limit=${limit}`];

    if (this.levelBasedVariants.has(input.gameId)) {
      const remoteLevelId = this.resolveRemoteLevelId(input.gameId, input.levelNumber);
      if (!remoteLevelId) {
        return null;
      }
      params.push(`levelId=${encodeURIComponent(remoteLevelId)}`);
    }

    return `/api/v1/leaderboard/${encodeURIComponent(remoteGameId)}?${params.join('&')}`;
  }

  private buildSubmitPayload(input: SubmitScoreInput): Record<string, unknown> | null {
    const remoteGameId = this.resolveRemoteGameId(input.gameId);
    const basePayload: Record<string, unknown> = {
      gameId: remoteGameId,
      score: Math.floor(input.score),
    };

    if (!this.levelBasedVariants.has(input.gameId)) {
      return basePayload;
    }

    const remoteLevelId = this.resolveRemoteLevelId(input.gameId, input.levelNumber);
    if (!remoteLevelId) {
      return null;
    }
    return { ...basePayload, levelId: remoteLevelId };
  }

  private mapQueryResponse(
    ok: boolean,
    status: number,
    data: RemoteLeaderboardResponse | null,
  ): LeaderboardQueryResult {
    if (status === 401) {
      return { status: 'UNAUTHENTICATED', entries: [] };
    }
    if (status === 404) {
      return { status: 'UNAVAILABLE', entries: [] };
    }
    if (!ok || !data || !Array.isArray(data.entries)) {
      return { status: 'ERROR', entries: [] };
    }
    const entries: LeaderboardEntryDTO[] = data.entries.map((entry) => ({
      rank: entry.rank,
      username: entry.username,
      score: entry.score,
      achievedAtIso: entry.achievedAt,
    }));
    return { status: 'OK', entries };
  }

  private resolveRemoteGameId(gameId: string): string {
    return this.remoteGameIdMap[gameId] ?? gameId;
  }

  private resolveRemoteLevelId(gameId: string, levelNumber?: number): string | undefined {
    if (levelNumber === undefined || !this.levelIdRegistry) {
      return undefined;
    }
    return this.levelIdRegistry.resolveRemoteId(gameId, levelNumber);
  }

  private clampLimit(limit: number): number {
    return Math.max(1, Math.min(100, Math.floor(limit)));
  }
}
