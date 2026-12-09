import type { IBoard } from '../board/iboard';
import type { ICoord } from '../topology/icoord';
import type { GameStatus } from './game-status';

/**
 * BaseGameState<TCell, TCoord, TDirection> (Data Interface)
 *
 * The foundational contract that EVERY game state snapshot shares across all variants
 * and grid geometries (hexagonal, triangular, square, etc.).
 * Specific variants extend this base with their own domain payloads (e.g. Lines tray,
 * Sort goals, Fit remaining pieces).
 */
export interface BaseGameState<
  TCell,
  TCoord extends ICoord = ICoord,
  TDirection = unknown,
> {
  /** The immutable geometry-agnostic board state. */
  readonly board: IBoard<TCell, TCoord, TDirection>;
  /** The cumulative score in the current session. */
  readonly score: number;
  /** The total number of executed moves. */
  readonly moveCount: number;
  /** The lifecycle status of the session. */
  readonly status: GameStatus;
}
