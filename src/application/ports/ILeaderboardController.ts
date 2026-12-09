import type { GameId } from '../dtos';

export interface ILeaderboardController {
  load(gameId?: GameId): Promise<void>;
  selectGame(gameId: GameId): Promise<void>;
  selectLevel(levelNumber: number): Promise<void>;
  refresh(): Promise<void>;
}
