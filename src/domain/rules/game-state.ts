import type { Board } from '../board/board';
import type { ICoord } from '../topology/icoord';
import type { GameStatus } from './game-status';

/**
 * BaseGameState<TCell, TCoord, TDirection> (Value Object / Interface)
 *
 * The foundational contract that EVERY game state snapshot shares across all variants
 * and grid geometries (hexagonal, triangular, square, etc.).
 * Specific variants extend this base with their own domain payloads (e.g. Lines tray,
 * Sort goals, Fit remaining pieces).
 */
export interface BaseGameState<
  TCell,
  TCoord extends ICoord = any,
  TDirection = any,
> {
  /** The immutable geometry-agnostic board state. */
  readonly board: Board<TCell, TCoord, TDirection>;
  /** The cumulative score in the current session. */
  readonly score: number;
  /** The total number of executed moves. */
  readonly moveCount: number;
  /** The lifecycle status of the session. */
  readonly status: GameStatus;
}
