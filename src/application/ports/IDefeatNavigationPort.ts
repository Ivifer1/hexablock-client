import type { GameId } from '../dtos';

export interface IDefeatNavigationPort {
  retry(gameId: GameId): void;
  goToLevels(gameId: GameId): void;
  goHome(): void;
}
