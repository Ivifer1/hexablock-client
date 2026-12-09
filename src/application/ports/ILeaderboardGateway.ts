import type {
  GameId,
  LeaderboardEntryDTO,
  ScoreSubmissionResultDTO,
} from '../dtos';

export type LeaderboardQueryStatus = 'OK' | 'UNAUTHENTICATED' | 'UNAVAILABLE' | 'ERROR';

export interface LeaderboardQueryInput {
  readonly gameId: GameId;
  readonly levelNumber?: number;
  readonly limit?: number;
}

export interface LeaderboardQueryResult {
  readonly status: LeaderboardQueryStatus;
  readonly entries: readonly LeaderboardEntryDTO[];
}

export interface SubmitScoreInput {
  readonly gameId: GameId;
  readonly score: number;
  readonly levelNumber?: number;
}

export interface ILeaderboardGateway {
  fetchTop(input: LeaderboardQueryInput): Promise<LeaderboardQueryResult>;
  submitScore(input: SubmitScoreInput): Promise<ScoreSubmissionResultDTO | null>;
}
