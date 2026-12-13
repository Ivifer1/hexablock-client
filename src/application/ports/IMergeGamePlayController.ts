import type { GameId, MergeSlideDirectionDTO } from '../dtos';

/**
 * IMergeGamePlayController (Input Port - ISP compliant, <= 6 members)
 *
 * Lean contract for Hexa Merge player actions: start, 6-direction slide,
 * 1-move undo, restart, and exit.
 */
export interface IMergeGamePlayController {
  start(gameId: GameId): Promise<void>;
  slide(direction: MergeSlideDirectionDTO): Promise<void>;
  undo(): Promise<void>;
  restart(): Promise<void>;
  exitToHome(): void;
}
