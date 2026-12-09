import type { ScoreSubmissionResultDTO } from '../../application/dtos';
import type {
  ILeaderboardGateway,
  LeaderboardQueryInput,
  LeaderboardQueryResult,
  SubmitScoreInput,
} from '../../application/ports';

/**
 * Null Object adapter used when HTTP backend connectivity is disabled.
 */
export class NoopLeaderboardGateway implements ILeaderboardGateway {
  public async fetchTop(_input: LeaderboardQueryInput): Promise<LeaderboardQueryResult> {
    return { status: 'UNAVAILABLE', entries: [] };
  }

  public async submitScore(_input: SubmitScoreInput): Promise<ScoreSubmissionResultDTO | null> {
    return null;
  }
}
