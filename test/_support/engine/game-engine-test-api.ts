import {
  GameEngine,
  MoveFailureCode,
  MoveOutcome,
  UndoLimit,
} from '../../../src/domain/engine';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import type { GameEvent } from '../../../src/domain/rules/game-event';
import { GameStatus } from '../../../src/domain/rules/game-status';
import type { ScoreResult } from '../../../src/domain/rules/iscoring-policy';
import type { FakeCell } from '../fake-cell';
import { FakeGameRules } from '../fake-game-rules';
import type { FakeGameState, FakeMove } from '../fake-game-state';
import { FakeScoringPolicy } from '../fake-scoring-policy';
import { RandomMother } from '../random/random-mother';
import { HexCoordMother } from '../topology/hex-coord-mother';
import { GameStateMother } from './game-state-mother';
import { SeededFakeGameRules } from './seeded-fake-game-rules';

/**
 * GameEngineTestAPI (Layer 2 Testing API)
 *
 * Encapsulates GameEngine assembly, turn execution, undo/redo, and seeded PRNG
 * wiring so clean tests read as domain stories without direct src/** imports.
 */
export class GameEngineTestAPI {
  private engine?: GameEngine<FakeCell, FakeMove, FakeGameState>;
  private random?: SeededRandom;
  private seededRules?: SeededFakeGameRules;
  private lastOutcomeSnapshot?: MoveOutcome<FakeGameState>;
  private capturedError?: Error;
  private recordedRolls: (string | undefined)[] = [];

  private constructor() {}

  public static create(): GameEngineTestAPI {
    return new GameEngineTestAPI();
  }

  public static statuses() {
    return GameStatus;
  }

  public static failureCodes() {
    return MoveFailureCode;
  }

  public givenUnstartedEngine(): this {
    this.resetObservables();
    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: new FakeGameRules(),
      scoring: new FakeScoringPolicy(),
    });
    return this;
  }

  public givenStartedArena(targetScore?: number): this {
    this.resetObservables();
    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: new FakeGameRules(),
      scoring: new FakeScoringPolicy(),
      undoLimit: UndoLimit.unlimited(),
    });
    this.engine.start(GameStateMother.freshArena(targetScore));
    return this;
  }

  public givenStartedArenaReadyForCombo(targetScore?: number): this {
    this.resetObservables();
    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: new FakeGameRules(),
      scoring: new FakeScoringPolicy(),
      undoLimit: UndoLimit.unlimited(),
    });
    this.engine.start(GameStateMother.arenaReadyForCombo(targetScore));
    return this;
  }

  public givenStartedArenaAboutToWin(currentScore: number, targetScore: number): this {
    this.resetObservables();
    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: new FakeGameRules(),
      scoring: new FakeScoringPolicy(),
      undoLimit: UndoLimit.unlimited(),
    });
    this.engine.start(GameStateMother.nearlyWonArena(currentScore, targetScore));
    return this;
  }

  public givenStartedArenaWithOneCellRemaining(): this {
    this.resetObservables();
    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: new FakeGameRules(),
      scoring: new FakeScoringPolicy(),
      undoLimit: UndoLimit.unlimited(),
    });
    this.engine.start(GameStateMother.oneCellRemainingArena());
    return this;
  }

  public givenStartedSeededArena(
    seed: number = RandomMother.PRIMARY_SEED,
    undoLimitMode: 'unlimited' | 'single' | 'disabled' = 'unlimited',
  ): this {
    this.resetObservables();
    this.random = new SeededRandom(seed);
    this.seededRules = new SeededFakeGameRules(this.random);
    const undoLimit = this.resolveUndoLimit(undoLimitMode);

    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: this.seededRules,
      scoring: new FakeScoringPolicy(),
      random: this.random,
      undoLimit,
    });
    this.engine.start(GameStateMother.freshArena());
    return this;
  }

  public whenStartingFreshArena(): this {
    this.capturedError = undefined;
    this.requireEngine().start(GameStateMother.freshArena());
    return this;
  }

  public whenQueryingState(): this {
    this.capturedError = undefined;
    try {
      this.requireEngine().getState();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenPlayerPlacesCell(q: number, r: number, id: string, value: number): this {
    this.capturedError = undefined;
    try {
      const move = GameStateMother.moveAt(q, r, id, value);
      this.lastOutcomeSnapshot = this.requireEngine().applyMove(move);
      this.recordedRolls.push(this.lastOutcomeSnapshot.state.extraFlag);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenNextMoveFailsRandomGeneration(): this {
    if (!this.seededRules) {
      throw new Error('Seeded rules not configured');
    }
    this.seededRules.armRandomFailureOnNextMove();
    return this;
  }

  public whenPlayerUndoesMove(): this {
    this.capturedError = undefined;
    try {
      this.lastOutcomeSnapshot = this.requireEngine().undo();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenPlayerRedoesMove(): this {
    this.capturedError = undefined;
    try {
      this.lastOutcomeSnapshot = this.requireEngine().redo();
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public get lastOutcomeSucceeded(): boolean | undefined {
    return this.lastOutcomeSnapshot?.success;
  }

  public get lastOutcomeEvents(): readonly GameEvent[] {
    return this.lastOutcomeSnapshot?.events ?? [];
  }

  public get lastOutcomeScoreResult(): ScoreResult | undefined {
    return this.lastOutcomeSnapshot?.scoreResult;
  }

  public get lastFailureCode(): MoveFailureCode | undefined {
    return this.lastOutcomeSnapshot?.failureReason?.code;
  }

  public get lastFailureMessage(): string | undefined {
    return this.lastOutcomeSnapshot?.failureReason?.message;
  }

  public get currentScore(): number {
    return this.requireEngine().getState().score;
  }

  public get currentMoveCount(): number {
    return this.requireEngine().getState().moveCount;
  }

  public get currentStatus(): GameStatus {
    return this.requireEngine().getState().status;
  }

  public get currentOccupiedCount(): number {
    return this.requireEngine().getState().board.occupiedCount;
  }

  public get currentRollTag(): string | undefined {
    return this.requireEngine().getState().extraFlag;
  }

  public get rollHistory(): readonly (string | undefined)[] {
    return this.recordedRolls;
  }

  public get canUndo(): boolean {
    return this.requireEngine().canUndo();
  }

  public get canRedo(): boolean {
    return this.requireEngine().canRedo();
  }

  public get undoCount(): number {
    return this.requireEngine().undoCount;
  }

  public get redoCount(): number {
    return this.requireEngine().redoCount;
  }

  public cellValueAt(q: number, r: number): number | undefined {
    return this.requireEngine().getState().board.getCell(HexCoordMother.coord(q, r))?.value;
  }

  public get currentPrngSnapshot(): number | undefined {
    return this.random?.snapshot();
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  private resolveUndoLimit(mode: 'unlimited' | 'single' | 'disabled'): UndoLimit {
    if (mode === 'single') return UndoLimit.singleMove();
    if (mode === 'disabled') return UndoLimit.disabled();
    return UndoLimit.unlimited();
  }

  private resetObservables(): void {
    this.random = undefined;
    this.seededRules = undefined;
    this.lastOutcomeSnapshot = undefined;
    this.capturedError = undefined;
    this.recordedRolls = [];
  }

  private requireEngine(): GameEngine<FakeCell, FakeMove, FakeGameState> {
    if (!this.engine) {
      throw new Error('GameEngine not configured');
    }
    return this.engine;
  }
}
