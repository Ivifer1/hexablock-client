import type {
  IDefeatController,
  IDefeatNavigationPort,
} from '../../application/ports';
import type {
  DefeatAction,
  DefeatViewDTO,
  GameId,
} from '../../application/value-objects';

export type DefeatViewReader = () => DefeatViewDTO | undefined;

export class DefeatController implements IDefeatController {
  private readonly handlers: Readonly<Record<DefeatAction, (gameId: GameId) => void>>;

  public constructor(
    private readonly readCurrentView: DefeatViewReader,
    private readonly navigation: IDefeatNavigationPort,
    customHandlers: Readonly<Record<string, (gameId: GameId) => void>> = {},
  ) {
    this.handlers = {
      RETRY: (gameId) => this.navigation.retry(gameId),
      GO_TO_LEVELS: (gameId) => this.navigation.goToLevels(gameId),
      GO_HOME: () => this.navigation.goHome(),
      ...customHandlers,
    };
  }

  public executeAction(action: DefeatAction): void {
    const view = this.readCurrentView();
    if (!view || !view.availableActions.includes(action)) {
      return;
    }
    const handler = Object.prototype.hasOwnProperty.call(this.handlers, action)
      ? this.handlers[action]
      : undefined;
    handler?.(view.gameId);
  }

  public goBack(): void {
    const view = this.readCurrentView();
    if (view && view.availableActions.includes('GO_TO_LEVELS')) {
      this.navigation.goToLevels(view.gameId);
      return;
    }
    this.navigation.goHome();
  }
}
