import type { BaseGameState } from './game-state';

/**
 * IProgressModel<TState> (Domain Strategy - C-001)
 *
 * Defines how a game variant derives progress metrics (score, goal completion,
 * and optional star rating 0..3) from an immutable game state snapshot without
 * variant conditionals in the engine or application layer.
 */
// Constraint `TState extends BaseGameState<unknown>` guarantees score and status exist.
export interface IProgressModel<TState extends BaseGameState<unknown>> {
  extractScore(state: TState): number;
  isGoalCompleted(state: TState): boolean;
  calculateStars(state: TState): number | undefined;
}
