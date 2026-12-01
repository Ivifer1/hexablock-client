import type { GameId, LevelNumber } from '../value-objects';

export interface ILevelSelectionNavigationPort {
  openLevel(gameId: GameId, levelNumber: LevelNumber): void;
  goBack(): void;
}
