import type { GameId } from '../value-objects';

export interface IDefeatNavigationPort {
  retry(gameId: GameId): void;
  goToLevels(gameId: GameId): void;
  goHome(): void;
}
