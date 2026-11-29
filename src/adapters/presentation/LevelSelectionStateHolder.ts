import type {
  GameId,
  LevelNumber,
  LevelSelectionItemDTO,
  ScreenLoadState,
} from '../../application/value-objects';

export interface LevelSelectionSnapshot {
  readonly gameId: GameId;
  readonly state: ScreenLoadState;
  readonly levels: readonly LevelSelectionItemDTO[];
  readonly isOffline: boolean;
  readonly lockedHintLevel: LevelNumber | null;
}

export function createInitialLevelSelectionSnapshot(
  gameId: GameId = '',
): LevelSelectionSnapshot {
  return {
    gameId,
    state: 'LOADING',
    levels: [],
    isOffline: false,
    lockedHintLevel: null,
  };
}

export class LevelSelectionStateHolder {
  private snapshot: LevelSelectionSnapshot;

  public constructor(initial: LevelSelectionSnapshot = createInitialLevelSelectionSnapshot()) {
    this.snapshot = initial;
  }

  public getSnapshot(): LevelSelectionSnapshot {
    return this.snapshot;
  }

  public replace(next: LevelSelectionSnapshot): LevelSelectionSnapshot {
    this.snapshot = next;
    return this.snapshot;
  }

  public setLockedHint(levelNumber: LevelNumber | null): LevelSelectionSnapshot {
    this.snapshot = {
      ...this.snapshot,
      lockedHintLevel: levelNumber,
    };
    return this.snapshot;
  }
}
