import type { GameEvent } from '../rules/game-event';
import type { BaseGameState } from '../rules/game-state';
import type { ScoreResult } from '../rules/iscoring-policy';
import type { MoveFailureReason } from './move-failure-reason';

/**
 * MoveOutcome<TState> (Value Object - DDD)
 *
 * Represents the immutable result of applying, undoing, or redoing a move
 * in the GameEngine.
 *
 * Invariants:
 * - Successful outcomes have failureReason === undefined.
 * - Rejected outcomes always carry a MoveFailureReason and an empty events array.
 * - Immutable after construction (Object.freeze).
 */
// Constraint `TState extends BaseGameState<unknown>` guarantees every outcome
// exposes a valid game state snapshot with board, score, moveCount, and status.
export class MoveOutcome<TState extends BaseGameState<unknown>> {
  public readonly success: boolean;
  public readonly state: TState;
  public readonly events: readonly GameEvent[];
  public readonly scoreResult?: ScoreResult;
  public readonly failureReason?: MoveFailureReason;

  private constructor(
    success: boolean,
    state: TState,
    events: readonly GameEvent[],
    scoreResult?: ScoreResult,
    failureReason?: MoveFailureReason,
  ) {
    this.success = success;
    this.state = state;
    this.events = Object.freeze([...events]);
    this.scoreResult = scoreResult;
    this.failureReason = failureReason;
    Object.freeze(this);
  }

  public static succeeded<TState extends BaseGameState<unknown>>(
    state: TState,
    events: readonly GameEvent[],
    scoreResult?: ScoreResult,
  ): MoveOutcome<TState> {
    return new MoveOutcome(true, state, events, scoreResult, undefined);
  }

  public static rejected<TState extends BaseGameState<unknown>>(
    state: TState,
    failureReason: MoveFailureReason,
  ): MoveOutcome<TState> {
    return new MoveOutcome(false, state, [], undefined, failureReason);
  }
}
