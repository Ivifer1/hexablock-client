import type { LeaderboardEntryDTO } from '../../application/dtos';
import type {
  ILeaderboardGateway,
  RemoteLeaderboardQuery,
  RemoteScoreSubmission,
} from '../../application/ports';
import type { HttpClient } from './http-client';

interface RemoteLeaderboardResponse {
  readonly gameId: string;
  readonly levelId?: string;
  readonly entries: readonly LeaderboardEntryDTO[];
}

export class HttpLeaderboardGateway implements ILeaderboardGateway {
  public constructor(private readonly http: HttpClient) {}

  public async fetchLeaderboard(
    query: RemoteLeaderboardQuery,
  ): Promise<readonly LeaderboardEntryDTO[]> {
    const params: string[] = [`audience=${encodeURIComponent(query.audience)}`];
    if (query.levelId) {
      params.push(`levelId=${encodeURIComponent(query.levelId)}`);
    }
    if (query.limit !== undefined) {
      params.push(`limit=${encodeURIComponent(String(query.limit))}`);
    }
    const path = `/api/v1/leaderboard/${encodeURIComponent(query.remoteGameId)}?${params.join('&')}`;
    const response = await this.http.get<RemoteLeaderboardResponse>(path);
    if (!response.ok || !response.data) {
      return [];
    }
    return response.data.entries ?? [];
  }

  public async submitScore(submission: RemoteScoreSubmission): Promise<void> {
    const body: Record<string, unknown> = {
      gameId: submission.remoteGameId,
      score: submission.score,
    };
    if (submission.levelId) {
      body.levelId = submission.levelId;
    }
    await this.http.post<unknown>('/api/v1/scores', body);
  }
}
