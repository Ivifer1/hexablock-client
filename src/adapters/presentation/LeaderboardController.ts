import type {
  GameId,
  LeaderboardLevelOptionDTO,
  LeaderboardStatus,
} from '../../application/dtos';
import type { GameModeDescriptor } from '../../application/modes';
import type {
  IGameModeCatalog,
  IHomeSessionReader,
  ILeaderboardController,
  ILeaderboardGateway,
  ILevelCatalogProvider,
  LeaderboardQueryResult,
} from '../../application/ports';
import type { ILeaderboardPresenter } from './LeaderboardPresenter';

export interface LeaderboardControllerDeps {
  readonly catalog: IGameModeCatalog;
  readonly gateway: ILeaderboardGateway;
  readonly sessionReader: IHomeSessionReader;
  readonly levelCatalogProvider?: ILevelCatalogProvider;
  readonly presenter: ILeaderboardPresenter;
  readonly limit?: number;
}

const DEFAULT_LEADERBOARD_LIMIT = 20;

export class LeaderboardController implements ILeaderboardController {
  private readonly catalog: IGameModeCatalog;
  private readonly gateway: ILeaderboardGateway;
  private readonly sessionReader: IHomeSessionReader;
  private readonly levelCatalogProvider?: ILevelCatalogProvider;
  private readonly presenter: ILeaderboardPresenter;
  private readonly limit: number;

  private selectedGameId: GameId | null = null;
  private selectedLevelNumber: number | null = null;
  private levels: readonly LeaderboardLevelOptionDTO[] = [];
  private requestCounter = 0;

  public constructor(deps: LeaderboardControllerDeps) {
    this.catalog = deps.catalog;
    this.gateway = deps.gateway;
    this.sessionReader = deps.sessionReader;
    this.levelCatalogProvider = deps.levelCatalogProvider;
    this.presenter = deps.presenter;
    this.limit = deps.limit ?? DEFAULT_LEADERBOARD_LIMIT;
  }

  public async load(gameId?: GameId): Promise<void> {
    const mode = this.resolveTargetMode(gameId);
    if (!mode) {
      this.presentEmpty('UNAVAILABLE');
      return;
    }

    this.selectedGameId = mode.id;
    const isLevelBased = mode.entryKind === 'LEVELS';
    if (!isLevelBased) {
      this.selectedLevelNumber = null;
      this.levels = [];
    } else if (this.selectedLevelNumber === null) {
      this.selectedLevelNumber = 1;
    }

    await this.fetchForMode(mode);
  }

  public async selectGame(gameId: GameId): Promise<void> {
    const mode = this.catalog.findById(gameId);
    if (!mode) {
      return;
    }
    this.selectedGameId = mode.id;
    this.levels = [];
    this.selectedLevelNumber = mode.entryKind === 'LEVELS' ? 1 : null;
    await this.fetchForMode(mode);
  }

  public async selectLevel(levelNumber: number): Promise<void> {
    if (!this.selectedGameId) {
      return;
    }
    const mode = this.catalog.findById(this.selectedGameId);
    if (!mode || mode.entryKind !== 'LEVELS') {
      return;
    }
    this.selectedLevelNumber = levelNumber;
    await this.fetchForMode(mode);
  }

  public async refresh(): Promise<void> {
    await this.load(this.selectedGameId ?? undefined);
  }

  private resolveTargetMode(requestedGameId?: GameId): GameModeDescriptor | undefined {
    if (requestedGameId) {
      const requested = this.catalog.findById(requestedGameId);
      if (requested) return requested;
    }
    if (this.selectedGameId) {
      const current = this.catalog.findById(this.selectedGameId);
      if (current) return current;
    }
    return this.catalog.findAll()[0];
  }

  private async fetchForMode(mode: GameModeDescriptor): Promise<void> {
    const requestId = ++this.requestCounter;
    const session = this.sessionReader.getSnapshot();

    if (!session.isAuthenticated) {
      this.presenter.present({
        status: 'UNAUTHENTICATED',
        selectedGameId: mode.id,
        levels: this.levels,
        selectedLevelNumber: this.selectedLevelNumber,
        entries: [],
        currentUsername: null,
        errorKey: null,
      });
      return;
    }

    this.presenter.present({
      status: 'LOADING',
      selectedGameId: mode.id,
      levels: this.levels,
      selectedLevelNumber: this.selectedLevelNumber,
      entries: [],
      currentUsername: session.displayName,
      errorKey: null,
    });

    if (mode.entryKind === 'LEVELS') {
      await this.ensureLevelsLoaded(mode);
      if (requestId !== this.requestCounter) return;
    }

    const result = await this.gateway.fetchTop({
      gameId: mode.id,
      levelNumber: this.selectedLevelNumber ?? undefined,
      limit: this.limit,
    });

    if (requestId !== this.requestCounter) {
      return;
    }

    this.presentQueryResult(mode.id, session.displayName, result);
  }

  private async ensureLevelsLoaded(mode: GameModeDescriptor): Promise<void> {
    if (this.levels.length > 0) {
      return;
    }
    if (this.levelCatalogProvider) {
      try {
        const catalogResult = await this.levelCatalogProvider.loadLevels(mode);
        this.levels = catalogResult.ok
          ? catalogResult.levels.map((level) => ({ levelNumber: level.levelNumber }))
          : this.fallbackLevelsFromDescriptor(mode);
      } catch {
        this.levels = this.fallbackLevelsFromDescriptor(mode);
      }
    } else {
      this.levels = this.fallbackLevelsFromDescriptor(mode);
    }

    if (this.levels.length > 0 && this.selectedLevelNumber === null) {
      this.selectedLevelNumber = this.levels[0].levelNumber;
    }
  }

  private fallbackLevelsFromDescriptor(
    mode: GameModeDescriptor,
  ): readonly LeaderboardLevelOptionDTO[] {
    const count = mode.totalLevels ?? 0;
    return Array.from({ length: count }, (_, idx) => ({ levelNumber: idx + 1 }));
  }

  private presentQueryResult(
    gameId: GameId,
    currentUsername: string | null,
    result: LeaderboardQueryResult,
  ): void {
    const statusMap: Record<LeaderboardQueryResult['status'], LeaderboardStatus> = {
      OK: 'READY',
      UNAUTHENTICATED: 'UNAUTHENTICATED',
      UNAVAILABLE: 'UNAVAILABLE',
      ERROR: 'ERROR',
    };
    const status = statusMap[result.status];

    this.presenter.present({
      status,
      selectedGameId: gameId,
      levels: this.levels,
      selectedLevelNumber: this.selectedLevelNumber,
      entries: result.entries,
      currentUsername,
      errorKey: status === 'ERROR' ? 'points.leaderboard.error' : null,
    });
  }

  private presentEmpty(status: LeaderboardStatus): void {
    this.presenter.present({
      status,
      selectedGameId: null,
      levels: [],
      selectedLevelNumber: null,
      entries: [],
      currentUsername: null,
      errorKey: null,
    });
  }
}
