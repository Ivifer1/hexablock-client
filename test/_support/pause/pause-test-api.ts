import { GameModeRegistry } from '../../../src/adapters/GameModeRegistry';
import {
  PauseController,
  PausePresenter,
  PauseStateHolder,
} from '../../../src/adapters/presentation';
import { PauseOutputStore } from '../../../src/adapters/state';
import type { GameModeDescriptor } from '../../../src/application/modes';
import type { IPauseNavigationPort } from '../../../src/application/ports';
import type { GameId, LevelNumber, PauseViewDTO } from '../../../src/application/dtos';

const DEFAULT_MODES: readonly GameModeDescriptor[] = [
  {
    id: 'lines',
    nameKey: 'game.lines.name',
    shortNameKey: 'game.lines.short_name',
    descriptionKey: 'game.lines.desc',
    entryKind: 'DIRECT',
    progressDescriptor: 'BEST_SCORE',
    previewKey: 'lines',
    iconKey: 'lines',
    accentColor: '#0891B2',
    hudComponents: ['SCORE', 'BEST'],
    controls: [],
  },
  {
    id: 'fit',
    nameKey: 'game.fit.name',
    shortNameKey: 'game.fit.short_name',
    descriptionKey: 'game.fit.desc',
    entryKind: 'LEVELS',
    progressDescriptor: 'LEVELS_STARS',
    totalLevels: 15,
    showsStars: true,
    previewKey: 'fit',
    iconKey: 'fit',
    accentColor: '#D97706',
    hudComponents: ['MOVES', 'TIME'],
    controls: ['UNDO', 'REDO', 'ROTATE'],
  },
  {
    id: 'sort',
    nameKey: 'game.sort.name',
    shortNameKey: 'game.sort.short_name',
    descriptionKey: 'game.sort.desc',
    entryKind: 'LEVELS',
    progressDescriptor: 'LEVELS',
    totalLevels: 15,
    previewKey: 'sort',
    iconKey: 'sort',
    accentColor: '#10B981',
    hudComponents: ['SCORE', 'GOALS'],
    controls: [],
  },
  {
    id: 'merge',
    nameKey: 'game.merge.name',
    shortNameKey: 'game.merge.short_name',
    descriptionKey: 'game.merge.desc',
    entryKind: 'DIRECT',
    progressDescriptor: 'BEST_SCORE',
    previewKey: 'merge',
    iconKey: 'merge',
    accentColor: '#8B5CF6',
    hudComponents: ['SCORE', 'BEST'],
    controls: ['UNDO', 'DIRECTIONS'],
  },
];

export const PauseModeMother = {
  fifthVariant(): GameModeDescriptor {
    return {
      id: 'hexa-fill',
      nameKey: 'game.hexa_fill.name',
      shortNameKey: 'game.hexa_fill.short_name',
      descriptionKey: 'game.hexa_fill.desc',
      entryKind: 'LEVELS',
      progressDescriptor: 'LEVELS',
      previewKey: 'hexa-fill',
      iconKey: 'hexa-fill',
      accentColor: '#EC4899',
      hudComponents: ['MOVES'],
      controls: ['UNDO'],
    };
  },
};

export interface RecordedPauseNavigationEvent {
  readonly kind: 'RESUME' | 'RESTART' | 'OPEN_SETTINGS' | 'EXIT_TO_HOME' | 'EXIT_TO_LEVELS';
  readonly gameId?: GameId;
  readonly levelNumber?: LevelNumber | null;
}

export class PauseTestAPI {
  private readonly modes: GameModeDescriptor[] = [...DEFAULT_MODES];
  private canOpenSettings = true;
  private controller!: PauseController;
  private output!: PauseOutputStore;
  private readonly events: RecordedPauseNavigationEvent[] = [];

  public givenCustomMode(descriptor: GameModeDescriptor): this {
    this.modes.push(descriptor);
    return this;
  }

  public givenSettingsAccessDisabled(): this {
    this.canOpenSettings = false;
    return this;
  }

  public build(): this {
    const registry = new GameModeRegistry(this.modes);
    const navigation: IPauseNavigationPort = {
      resume: () => {
        this.events.push({ kind: 'RESUME' });
      },
      restart: (gameId, levelNumber) => {
        this.events.push({ kind: 'RESTART', gameId, levelNumber });
      },
      openSettings: () => {
        this.events.push({ kind: 'OPEN_SETTINGS' });
      },
      exitToHome: (gameId) => {
        this.events.push({ kind: 'EXIT_TO_HOME', gameId });
      },
      exitToLevels: (gameId) => {
        this.events.push({ kind: 'EXIT_TO_LEVELS', gameId });
      },
    };

    this.output = new PauseOutputStore();
    const state = new PauseStateHolder({
      isOpen: false,
      gameId: 'lines',
      levelNumber: null,
      canOpenSettings: this.canOpenSettings,
      pendingConfirmation: null,
    });
    const presenter = new PausePresenter(this.output, registry);
    this.controller = new PauseController(state, presenter, navigation);
    return this;
  }

  public whenPauseIsOpened(gameId: GameId, levelNumber: LevelNumber | null = null): this {
    this.controller.open(gameId, levelNumber);
    return this;
  }

  public whenExitConfirmationIsOpened(
    gameId: GameId,
    levelNumber: LevelNumber | null = null,
    kind: 'EXIT' | 'EXIT_TO_LEVELS' = 'EXIT',
  ): this {
    this.controller.open(gameId, levelNumber, kind);
    return this;
  }

  public whenResumeIsPressed(): this {
    this.controller.resume();
    return this;
  }

  public whenRestartIsRequested(): this {
    this.controller.requestConfirmation('RESTART');
    return this;
  }

  public whenExitIsRequested(): this {
    this.controller.requestConfirmation('EXIT');
    return this;
  }

  public whenPendingActionIsConfirmed(): this {
    this.controller.resolveConfirmation(true);
    return this;
  }

  public whenPendingActionIsCanceled(): this {
    this.controller.resolveConfirmation(false);
    return this;
  }

  public whenSettingsIsPressed(): this {
    this.controller.openSettings();
    return this;
  }

  public whenHardwareBackIsPressed(): this {
    this.controller.handleBack();
    return this;
  }

  public currentView(): PauseViewDTO | undefined {
    return this.output.current;
  }

  public navigationEvents(): readonly RecordedPauseNavigationEvent[] {
    return this.events;
  }
}
