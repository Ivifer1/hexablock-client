import type { GameEvent } from '../rules/game-event';
import type { BaseGameState } from '../rules/game-state';
import type { ScoreResult } from '../rules/iscoring-policy';
import type { RandomSnapshot } from './random-snapshot';

// Constraint `TState extends BaseGameState<unknown>` guarantees every recorded
// snapshot exposes board, score, moveCount, and status.
export interface MoveRecordParams<TMove, TState extends BaseGameState<unknown>> {
  readonly move: TMove;
  readonly beforeState: TState;
  readonly afterState: TState;
  readonly events: readonly GameEvent[];
  readonly scoreResult: ScoreResult;
  readonly randomBefore?: RandomSnapshot;
  readonly randomAfter?: RandomSnapshot;
}

/**
 * MoveRecord<TMove, TState> (Value Object - DDD / Memento & Command Record - GoF)
 *
 * Captures the immutable before/after snapshots, emitted domain events, score
 * result, and PRNG snapshots for a single executed turn.
 */
export class MoveRecord<TMove, TState extends BaseGameState<unknown>> {
  public readonly move: TMove;
  public readonly beforeState: TState;
  public readonly afterState: TState;
  public readonly events: readonly GameEvent[];
  public readonly scoreResult: ScoreResult;
  public readonly randomBefore?: RandomSnapshot;
  public readonly randomAfter?: RandomSnapshot;

  private constructor(params: MoveRecordParams<TMove, TState>) {
    this.move = params.move;
    this.beforeState = params.beforeState;
    this.afterState = params.afterState;
    this.events = Object.freeze([...params.events]);
    this.scoreResult = params.scoreResult;
    this.randomBefore = params.randomBefore;
    this.randomAfter = params.randomAfter;
    Object.freeze(this);
  }

  public static create<TMove, TState extends BaseGameState<unknown>>(
    params: MoveRecordParams<TMove, TState>,
  ): MoveRecord<TMove, TState> {
    return new MoveRecord(params);
  }
}
