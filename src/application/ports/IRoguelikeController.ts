import type { GameId } from '../dtos';

export interface IRoguelikeController {
  startRun(gameId: GameId): void;
  restartRun(): void;
  selectHandTile(index: number): void;
  pressBoardCell(q: number, r: number): void;
  playHand(): void;
  exitToHome(): void;
}
