import type { GameId, LevelNumber } from '../value-objects';

export interface ILevelSelectionController {
  load(gameId: GameId): void;
  selectLevel(levelNumber: LevelNumber): void;
  retry(): void;
  goBack(): void;
}
