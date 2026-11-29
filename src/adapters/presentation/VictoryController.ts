import type {
  IVictoryController,
  IVictoryNavigationPort,
} from '../../application/ports';
import type {
  GameId,
  VictoryAction,
  VictoryViewDTO,
} from '../../application/value-objects';

export type VictoryViewReader = () => VictoryViewDTO | undefined;

export class VictoryController implements IVictoryController {
  private readonly handlers: Readonly<Record<VictoryAction, (gameId: GameId) => void>>;

  public constructor(
    private readonly readCurrentView: VictoryViewReader,
    private readonly navigation: IVictoryNavigationPort,
  ) {
    this.handlers = {
      NEXT_LEVEL: (gameId) => this.navigation.nextLevel(gameId),
      REPLAY_LEVEL: (gameId) => this.navigation.replayLevel(gameId),
      NEW_GAME: (gameId) => this.navigation.newGame(gameId),
      KEEP_PLAYING: (gameId) => this.navigation.keepPlaying(gameId),
      GO_TO_LEVELS: (gameId) => this.navigation.goToLevels(gameId),
      GO_HOME: () => this.navigation.goHome(),
    };
  }

  public executeAction(action: VictoryAction): void {
    const view = this.readCurrentView();
    if (!view || !view.availableActions.includes(action)) {
      return;
    }
    this.handlers[action](view.gameId);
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
