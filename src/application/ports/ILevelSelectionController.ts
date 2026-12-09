import type { GameId, LevelNumber } from '../dtos';

export interface ILevelSelectionController {
  load(gameId: GameId): void;
  selectLevel(levelNumber: LevelNumber): void;
  retry(): void;
  goBack(): void;
}
