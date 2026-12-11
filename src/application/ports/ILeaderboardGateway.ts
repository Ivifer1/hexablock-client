import type {
  LeaderboardAudience,
  LeaderboardEntryDTO,
} from '../dtos';

export interface RemoteLeaderboardQuery {
  readonly remoteGameId: string;
  readonly levelId?: string;
  readonly audience: LeaderboardAudience;
  readonly limit?: number;
}

export interface RemoteScoreSubmission {
  readonly remoteGameId: string;
  readonly score: number;
  readonly levelId?: string;
}

/**
 * Output port for reading rankings and submitting scores for any registered
 * game variant.
 */
export interface ILeaderboardGateway {
  fetchLeaderboard(
    query: RemoteLeaderboardQuery,
  ): Promise<readonly LeaderboardEntryDTO[]>;
  submitScore(submission: RemoteScoreSubmission): Promise<void>;
}
