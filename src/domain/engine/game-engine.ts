import type { IRandom } from '../random/irandom';
import type { BaseGameState } from '../rules/game-state';
import { GameStatus } from '../rules/game-status';
import type { IGameRules } from '../rules/igame-rules';
import type { IScoringPolicy } from '../rules/iscoring-policy';
import {
  TurnExecutionResult,
  TurnExecutionService,
} from '../services/turn-execution.service';
import { MoveFailureReason } from './move-failure-reason';
import { MoveHistory } from './move-history';
import { MoveOutcome } from './move-outcome';
import { MoveRecord } from './move-record';
import { createRandomSnapshot, type RandomSnapshot } from './random-snapshot';
import { UndoLimit } from './undo-limit';

// Constraint `TState extends BaseGameState<TCell>` guarantees every variant state
// exposes board, score, moveCount, and status for generic turn orchestration.
export interface GameEngineConfig<
  TCell,
  TMove,
  TState extends BaseGameState<TCell>,
> {
  readonly rules: IGameRules<TCell, TMove, TState>;
  readonly scoring: IScoringPolicy<TState>;
  readonly random?: IRandom;
  readonly undoLimit?: UndoLimit;
  readonly turnExecutionService?: TurnExecutionService<TCell, TMove, TState>;
}

/**
 * GameEngine<TCell, TMove, TState> (Facade, Template Method & Strategy - GoF)
 *
 * Generic, variant-agnostic orchestrator for any hexagonal puzzle game session.
 * Enforces session preconditions, delegates turn transformation phases to
 * TurnExecutionService, and coordinates anti-cheat Undo/Redo via MoveHistory
 * and RandomSnapshot restoration.
 */
export class GameEngine<
  TCell,
  TMove,
  TState extends BaseGameState<TCell>,
> {
  private readonly rules: IGameRules<TCell, TMove, TState>;
  private readonly turnExecutionService: TurnExecutionService<TCell, TMove, TState>;
  private readonly random?: IRandom;
  private readonly history: MoveHistory<TMove, TState>;
  private currentState?: TState;

  public constructor(config: GameEngineConfig<TCell, TMove, TState>) {
    this.rules = config.rules;
    this.turnExecutionService =
      config.turnExecutionService ??
      new TurnExecutionService<TCell, TMove, TState>(config.rules, config.scoring);
    this.random = config.random;
    this.history = new MoveHistory<TMove, TState>(config.undoLimit ?? UndoLimit.unlimited());
  }

  /**
   * Starts or resets the session with the given initial state and clears history (UC-001).
   */
  public start(initialState: TState): void {
    this.currentState = initialState;
    this.history.clear();
  }

  /**
   * Executes the 5-phase turn lifecycle atomically (UC-002, UC-004).
   * Restores the PRNG snapshot and leaves state/history unchanged if execution throws.
   */
  public applyMove(move: TMove): MoveOutcome<TState> {
    const beforeState = this.requireState();

    if (beforeState.status !== GameStatus.PLAYING) {
      return MoveOutcome.rejected(beforeState, MoveFailureReason.gameAlreadyFinished());
    }

    if (!this.rules.isValidMove(beforeState, move)) {
      return MoveOutcome.rejected(beforeState, MoveFailureReason.invalidMove());
    }

    const randomBefore = this.captureRandomSnapshot();
    const turnResult = this.executeTurnAtomically(beforeState, move, randomBefore);
    const randomAfter = this.captureRandomSnapshot();

    const record = MoveRecord.create({
      move,
      beforeState,
      afterState: turnResult.finalState,
      events: turnResult.events,
      scoreResult: turnResult.scoreResult,
      randomBefore,
      randomAfter,
    });

    this.history.record(record);
    this.currentState = turnResult.finalState;

    return MoveOutcome.succeeded(
      turnResult.finalState,
      turnResult.events,
      turnResult.scoreResult,
    );
  }

  /**
   * Restores the previous state and PRNG snapshot from history (UC-003).
   */
  public undo(): MoveOutcome<TState> {
    const state = this.requireState();
    const record = this.history.popUndo();

    if (!record) {
      return MoveOutcome.rejected(state, MoveFailureReason.nothingToUndo());
    }

    this.restoreRandomSnapshot(record.randomBefore);
    this.currentState = record.beforeState;

    return MoveOutcome.succeeded(record.beforeState, []);
  }

  /**
   * Reapplies the most recently undone move and restores its post-turn PRNG snapshot (UC-003).
   */
  public redo(): MoveOutcome<TState> {
    const state = this.requireState();
    const record = this.history.popRedo();

    if (!record) {
      return MoveOutcome.rejected(state, MoveFailureReason.nothingToRedo());
    }

    this.restoreRandomSnapshot(record.randomAfter);
    this.currentState = record.afterState;

    return MoveOutcome.succeeded(record.afterState, record.events, record.scoreResult);
  }

  /**
   * Returns the current immutable game state snapshot.
   * Throws if start() has not been called yet.
   */
  public getState(): TState {
    return this.requireState();
  }

  public canUndo(): boolean {
    return this.history.canUndo();
  }

  public canRedo(): boolean {
    return this.history.canRedo();
  }

  public get undoCount(): number {
    return this.history.undoCount;
  }

  public get redoCount(): number {
    return this.history.redoCount;
  }

  private executeTurnAtomically(
    beforeState: TState,
    move: TMove,
    randomBefore?: RandomSnapshot,
  ): TurnExecutionResult<TState> {
    try {
      return this.turnExecutionService.execute(beforeState, move);
    } catch (error) {
      this.restoreRandomSnapshot(randomBefore);
      throw error;
    }
  }

  private requireState(): TState {
    if (!this.currentState) {
      throw new Error('GameEngine has not been started. Call start(initialState) first.');
    }
    return this.currentState;
  }

  private captureRandomSnapshot(): RandomSnapshot | undefined {
    if (!this.random) {
      return undefined;
    }
    return createRandomSnapshot(this.random.snapshot());
  }

  private restoreRandomSnapshot(snapshot?: RandomSnapshot): void {
    if (this.random && snapshot) {
      this.random.restore(snapshot.value);
    }
  }
}
