import type {
  LeaderboardQueryInput,
  LeaderboardViewDTO,
} from '../dtos';
import type { IGameModeCatalog } from '../ports/IGameModeRegistry';
import type { ILeaderboardGateway } from '../ports/ILeaderboardGateway';
import type { IUseCase } from '../ports/IUseCase';

/**
 * Generic leaderboard reader fed by IGameModeCatalog so any registered game
 * variant (and any future variant) works without variant conditionals.
 */
export class LoadLeaderboardUseCase
  implements IUseCase<LeaderboardQueryInput, LeaderboardViewDTO>
{
  public constructor(
    private readonly modeCatalog: IGameModeCatalog,
    private readonly gateway: ILeaderboardGateway,
  ) {}

  public async execute(input: LeaderboardQueryInput): Promise<LeaderboardViewDTO> {
    const mode = this.modeCatalog.findById(input.gameId);
    const remoteGameId = mode?.remoteGameId ?? input.gameId;
    const entries = await this.gateway.fetchLeaderboard({
      remoteGameId,
      levelId: input.levelId,
      audience: input.audience,
      limit: input.limit,
    });
    return {
      gameId: input.gameId,
      remoteGameId,
      ...(input.levelId ? { levelId: input.levelId } : {}),
      audience: input.audience,
      entries,
    };
  }
}
