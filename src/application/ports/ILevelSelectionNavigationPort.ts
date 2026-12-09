import type { GameId, LevelNumber } from '../dtos';

export interface ILevelSelectionNavigationPort {
  openLevel(gameId: GameId, levelNumber: LevelNumber): void;
  goBack(): void;
}
