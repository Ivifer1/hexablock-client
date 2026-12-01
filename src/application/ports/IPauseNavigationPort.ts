import type { GameId, LevelNumber } from '../value-objects';

export interface IPauseNavigationPort {
  resume(): void;
  restart(gameId: GameId, levelNumber: LevelNumber | null): void;
  openSettings(): void;
  exitToHome(): void;
}
