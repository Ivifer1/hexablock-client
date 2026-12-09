import type {
  GameId,
  LeaderboardEntryDTO,
  LeaderboardLevelOptionDTO,
  LeaderboardModeOptionDTO,
  LeaderboardStatus,
} from '../../application/dtos';
import type { IGameModeCatalog } from '../../application/ports';
import type { ILeaderboardOutputPort } from '../../application/ports/output';

export interface LeaderboardPresentationState {
  readonly status: LeaderboardStatus;
  readonly selectedGameId: GameId | null;
  readonly levels: readonly LeaderboardLevelOptionDTO[];
  readonly selectedLevelNumber: number | null;
  readonly entries: readonly LeaderboardEntryDTO[];
  readonly currentUsername: string | null;
  readonly errorKey: string | null;
}

export interface ILeaderboardPresenter {
  present(state: LeaderboardPresentationState): void;
}

/**
 * Maps registered game mode descriptors and leaderboard query state into
 * LeaderboardViewDTO without hardcoding any concrete variant.
 */
export class LeaderboardPresenter implements ILeaderboardPresenter {
  public constructor(
    private readonly output: ILeaderboardOutputPort,
    private readonly catalog: IGameModeCatalog,
  ) {}

  public present(state: LeaderboardPresentationState): void {
    const modes: LeaderboardModeOptionDTO[] = this.catalog.findAll().map((mode) => ({
      gameId: mode.id,
      nameKey: mode.nameKey,
      shortNameKey: mode.shortNameKey ?? mode.nameKey,
      iconKey: mode.iconKey,
      accentColor: mode.accentColor,
      rankingKind: mode.entryKind === 'LEVELS' ? 'LEVEL' : 'GAME',
    }));

    this.output.render({
      status: state.status,
      modes,
      selectedGameId: state.selectedGameId,
      levels: state.levels,
      selectedLevelNumber: state.selectedLevelNumber,
      entries: state.entries,
      currentUsername: state.currentUsername,
      errorKey: state.errorKey,
    });
  }
}
