import type { GameEvent } from '../rules/game-event';
import type { BaseGameState } from '../rules/game-state';
import type { IGameRules } from '../rules/igame-rules';
import type { IScoringPolicy, ScoreResult } from '../rules/iscoring-policy';

// Constraint `TState extends BaseGameState<unknown>` guarantees score, moveCount,
// board, and status exist on every turn result snapshot.
export interface TurnExecutionResult<TState extends BaseGameState<unknown>> {
  readonly finalState: TState;
  readonly events: readonly GameEvent[];
  readonly scoreResult: ScoreResult;
}

/**
 * TurnExecutionService<TCell, TMove, TState> (Stateless Domain Service / GoF Strategy Orchestrator)
 *
 * Stateless service with a single public method (`execute`) that
 * coordinates TState/Board, IGameRules, and IScoringPolicy across the
 * 4 transformation phases of a turn:
 * Execution -> Resolution -> Scoring -> Evaluation.
 */
export class TurnExecutionService<
  TCell,
  TMove,
  TState extends BaseGameState<TCell>,
> {
  private readonly rules: IGameRules<TCell, TMove, TState>;
  private readonly scoring: IScoringPolicy<TState>;

  public constructor(
    rules: IGameRules<TCell, TMove, TState>,
    scoring: IScoringPolicy<TState>,
  ) {
    this.rules = rules;
    this.scoring = scoring;
  }

  /**
   * Executes the pure turn pipeline and returns the immutable resulting state,
   * domain events, and score breakdown.
   */
  public execute(beforeState: TState, move: TMove): TurnExecutionResult<TState> {
    const appliedState = this.rules.applyMove(beforeState, move);
    const resolution = this.rules.resolve(appliedState);
    const scoreResult = this.scoring.calculateTurnScore({
      beforeState,
      afterState: resolution.nextState,
      events: resolution.events,
      moveNumber: resolution.nextState.moveCount,
    });
    const scoredState = Object.freeze({
      ...resolution.nextState,
      score: scoreResult.newTotalScore,
    }) as TState;
    const nextStatus = this.rules.evaluateStatus(scoredState);
    const finalState = Object.freeze({
      ...scoredState,
      status: nextStatus,
    }) as TState;

    return Object.freeze({
      finalState,
      events: Object.freeze([...resolution.events]),
      scoreResult,
    });
  }
}
