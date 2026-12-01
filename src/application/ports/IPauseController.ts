import type {
  GameId,
  LevelNumber,
  PauseConfirmationKind,
} from '../value-objects';

export interface IPauseController {
  open(gameId: GameId, levelNumber?: LevelNumber | null): void;
  resume(): void;
  requestConfirmation(kind: PauseConfirmationKind): void;
  resolveConfirmation(confirmed: boolean): void;
  openSettings(): void;
  handleBack(): void;
}
