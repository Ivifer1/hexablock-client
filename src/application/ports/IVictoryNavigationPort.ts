import type { GameId } from '../value-objects';

export interface IVictoryNavigationPort {
  nextLevel(gameId: GameId): void;
  replayLevel(gameId: GameId): void;
  newGame(gameId: GameId): void;
  keepPlaying(gameId: GameId): void;
  goToLevels(gameId: GameId): void;
  goHome(): void;
}
