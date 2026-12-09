import type {
  GameId,
  LevelNumber,
  PauseConfirmationKind,
} from '../dtos';

export interface IPauseController {
  open(
    gameId: GameId,
    levelNumber?: LevelNumber | null,
    initialConfirmation?: PauseConfirmationKind | null,
  ): void;
  resume(): void;
  requestConfirmation(kind: PauseConfirmationKind): void;
  resolveConfirmation(confirmed: boolean): void;
  openSettings(): void;
  handleBack(): void;
}
