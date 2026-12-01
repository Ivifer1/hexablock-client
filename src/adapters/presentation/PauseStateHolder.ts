import type {
  GameId,
  LevelNumber,
  PauseConfirmationKind,
} from '../../application/value-objects';

export interface PauseSnapshot {
  readonly isOpen: boolean;
  readonly gameId: GameId;
  readonly levelNumber: LevelNumber | null;
  readonly canOpenSettings: boolean;
  readonly pendingConfirmation: PauseConfirmationKind | null;
}

export class PauseStateHolder {
  private snapshot: PauseSnapshot;

  public constructor(initial: PauseSnapshot) {
    this.snapshot = { ...initial };
  }

  public getSnapshot(): PauseSnapshot {
    return this.snapshot;
  }

  public update(patch: Partial<PauseSnapshot>): PauseSnapshot {
    this.snapshot = {
      ...this.snapshot,
      ...patch,
    };
    return this.snapshot;
  }
}
