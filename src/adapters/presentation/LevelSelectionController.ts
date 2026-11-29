import type {
  IGameModeCatalog,
  ILevelCatalogProvider,
  ILevelSelectionController,
  ILevelSelectionNavigationPort,
  LevelCatalogResult,
} from '../../application/ports';
import type { GameId, LevelNumber } from '../../application/value-objects';
import type { ILevelSelectionPresenter } from './LevelSelectionPresenter';
import type { LevelSelectionStateHolder } from './LevelSelectionStateHolder';

export interface LevelSelectionControllerDeps {
  readonly catalog: IGameModeCatalog;
  readonly provider: ILevelCatalogProvider;
  readonly navigation: ILevelSelectionNavigationPort;
  readonly state: LevelSelectionStateHolder;
  readonly presenter: ILevelSelectionPresenter;
}

function isPromiseLike<T>(value: T | Promise<T>): value is Promise<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'then' in value &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

export class LevelSelectionController implements ILevelSelectionController {
  private readonly catalog: IGameModeCatalog;
  private readonly provider: ILevelCatalogProvider;
  private readonly navigation: ILevelSelectionNavigationPort;
  private readonly state: LevelSelectionStateHolder;
  private readonly presenter: ILevelSelectionPresenter;
  private loadSequence = 0;

  public constructor(deps: LevelSelectionControllerDeps) {
    this.catalog = deps.catalog;
    this.provider = deps.provider;
    this.navigation = deps.navigation;
    this.state = deps.state;
    this.presenter = deps.presenter;
  }

  public load(gameId: GameId): void {
    const sequence = ++this.loadSequence;
    const descriptor = this.catalog.findById(gameId);

    if (!descriptor) {
      this.publishError(gameId);
      return;
    }

    const resultOrPromise = this.safeInvokeProvider(descriptor);
    if (!resultOrPromise) {
      this.publishError(gameId);
      return;
    }

    if (!isPromiseLike(resultOrPromise)) {
      this.applyCatalogResult(gameId, resultOrPromise);
      return;
    }

    this.publishLoading(gameId);
    void resultOrPromise.then(
      (result) => {
        if (sequence !== this.loadSequence) return;
        this.applyCatalogResult(gameId, result);
      },
      () => {
        if (sequence !== this.loadSequence) return;
        this.publishError(gameId);
      },
    );
  }

  public selectLevel(levelNumber: LevelNumber): void {
    const snapshot = this.state.getSnapshot();
    const target = snapshot.levels.find((item) => item.levelNumber === levelNumber);
    if (!target) return;

    if (target.status === 'LOCKED') {
      const requiredLevel = Math.max(1, target.levelNumber - 1);
      this.presenter.present(this.state.setLockedHint(requiredLevel));
      return;
    }

    if (snapshot.lockedHintLevel !== null) {
      this.presenter.present(this.state.setLockedHint(null));
    }
    this.navigation.openLevel(snapshot.gameId, target.levelNumber);
  }

  public retry(): void {
    const { gameId } = this.state.getSnapshot();
    if (!gameId) return;
    this.load(gameId);
  }

  public goBack(): void {
    this.loadSequence += 1;
    this.navigation.goBack();
  }

  private safeInvokeProvider(
    descriptor: NonNullable<ReturnType<IGameModeCatalog['findById']>>,
  ): LevelCatalogResult | Promise<LevelCatalogResult> | null {
    try {
      return this.provider.loadLevels(descriptor);
    } catch {
      return null;
    }
  }

  private publishLoading(gameId: GameId): void {
    this.presenter.present(
      this.state.replace({
        gameId,
        state: 'LOADING',
        levels: [],
        isOffline: false,
        lockedHintLevel: null,
      }),
    );
  }

  private publishError(gameId: GameId): void {
    this.presenter.present(
      this.state.replace({
        gameId,
        state: 'ERROR',
        levels: [],
        isOffline: false,
        lockedHintLevel: null,
      }),
    );
  }

  private applyCatalogResult(gameId: GameId, result: LevelCatalogResult): void {
    if (!result.ok) {
      this.publishError(gameId);
      return;
    }

    this.presenter.present(
      this.state.replace({
        gameId,
        state: result.levels.length === 0 ? 'EMPTY' : 'NORMAL',
        levels: result.levels,
        isOffline: result.isOffline,
        lockedHintLevel: null,
      }),
    );
  }
}
