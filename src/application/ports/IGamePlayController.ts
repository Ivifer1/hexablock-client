import type { GameId } from '../dtos';

export interface IGamePlayController {
  start(gameId: GameId): Promise<void>;
  selectTrayPiece(trayIndex: number): void;
  placeAtCell(q: number, r: number): Promise<void>;
  togglePause(): void;
  restart(): Promise<void>;
  exitToHome(): void;
}
