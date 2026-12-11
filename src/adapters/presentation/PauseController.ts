import type {
  IPauseController,
  IPauseNavigationPort,
} from '../../application/ports';
import type {
  GameId,
  LevelNumber,
  PauseConfirmationKind,
} from '../../application/dtos';
import type { IPausePresenter } from './PausePresenter';
import type { PauseSnapshot, PauseStateHolder } from './PauseStateHolder';

export class PauseController implements IPauseController {
  private readonly confirmHandlers: Readonly<
    Record<PauseConfirmationKind, (snapshot: PauseSnapshot) => void>
  >;
  private closeOnConfirmationCancel = false;

  public constructor(
    private readonly state: PauseStateHolder,
    private readonly presenter: IPausePresenter,
    private readonly navigation: IPauseNavigationPort,
  ) {
    this.confirmHandlers = {
      RESTART: (snapshot) =>
        this.navigation.restart(snapshot.gameId, snapshot.levelNumber),
      EXIT: (snapshot) => this.navigation.exitToHome(snapshot.gameId),
      EXIT_TO_LEVELS: (snapshot) => {
        if (this.navigation.exitToLevels) {
          this.navigation.exitToLevels(snapshot.gameId);
          return;
        }
        this.navigation.exitToHome(snapshot.gameId);
      },
    };
  }

  public open(
    gameId: GameId,
    levelNumber: LevelNumber | null = null,
    initialConfirmation: PauseConfirmationKind | null = null,
  ): void {
    this.closeOnConfirmationCancel = initialConfirmation !== null;
    const next = this.state.update({
      isOpen: true,
      gameId,
      levelNumber,
      pendingConfirmation: initialConfirmation,
    });
    this.presenter.present(next);
  }

  public resume(): void {
    this.closeOnConfirmationCancel = false;
    const next = this.state.update({
      isOpen: false,
      pendingConfirmation: null,
    });
    this.presenter.present(next);
    this.navigation.resume();
  }

  public requestConfirmation(kind: PauseConfirmationKind): void {
    this.closeOnConfirmationCancel = false;
    const next = this.state.update({ pendingConfirmation: kind });
    this.presenter.present(next);
  }

  public resolveConfirmation(confirmed: boolean): void {
    const current = this.state.getSnapshot();
    const pending = current.pendingConfirmation;
    if (!pending) {
      return;
    }

    if (!confirmed) {
      if (this.closeOnConfirmationCancel) {
        this.resume();
        return;
      }
      const next = this.state.update({ pendingConfirmation: null });
      this.presenter.present(next);
      return;
    }

    this.closeOnConfirmationCancel = false;
    const next = this.state.update({
      isOpen: false,
      pendingConfirmation: null,
    });
    this.presenter.present(next);
    this.confirmHandlers[pending](current);
  }

  public openSettings(): void {
    const current = this.state.getSnapshot();
    if (!current.canOpenSettings) {
      return;
    }
    const next = this.state.update({ pendingConfirmation: null });
    this.presenter.present(next);
    this.navigation.openSettings();
  }

  public handleBack(): void {
    const current = this.state.getSnapshot();
    if (!current.isOpen) {
      return;
    }
    if (current.pendingConfirmation !== null) {
      this.resolveConfirmation(false);
      return;
    }
    this.resume();
  }
}
