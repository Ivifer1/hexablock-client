import type { ScoreSubmissionInput } from '../dtos';
import type { IGameModeCatalog } from '../ports/IGameModeRegistry';
import type { ILeaderboardGateway } from '../ports/ILeaderboardGateway';
import type { IUseCase } from '../ports/IUseCase';

/**
 * Generic score submission use case fed by IGameModeCatalog. Decorated with
 * AOP aspects in CompositionRoot so every game variant submits scores cleanly.
 */
export class SubmitGameScoreUseCase
  implements IUseCase<ScoreSubmissionInput, void>
{
  public constructor(
    private readonly modeCatalog: IGameModeCatalog,
    private readonly gateway: ILeaderboardGateway,
  ) {}

  public async execute(input: ScoreSubmissionInput): Promise<void> {
    const normalizedScore = Math.max(0, Math.floor(input.score));
    if (normalizedScore <= 0) {
      return;
    }
    const mode = this.modeCatalog.findById(input.gameId);
    const remoteGameId = mode?.remoteGameId ?? input.gameId;
    await this.gateway.submitScore({
      remoteGameId,
      score: normalizedScore,
      ...(input.levelId ? { levelId: input.levelId } : {}),
    });
  }
}
