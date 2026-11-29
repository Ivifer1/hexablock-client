import {
  ApplyMoveUseCase,
  StartGameUseCase,
  UndoRedoUseCase,
} from '../../../src/application/use-cases';
import { HistoryDirection } from '../../../src/application/value-objects/history-direction';
import {
  GameEngine,
  MoveFailureCode,
  MoveOutcome,
  UndoLimit,
} from '../../../src/domain/engine';
import { SeededRandom } from '../../../src/domain/random/seeded-random';
import { GameStatus } from '../../../src/domain/rules/game-status';
import { BoardMother } from '../board-mother';
import { GameStateMother } from '../engine/game-state-mother';
import { SeededFakeGameRules } from '../engine/seeded-fake-game-rules';
import type { FakeCell } from '../fake-cell';
import { createFakeGameState, FakeGameState, FakeMove } from '../fake-game-state';
import { FakeScoringPolicy } from '../fake-scoring-policy';
import { RandomMother } from '../random/random-mother';

/**
 * GameUseCasesTestAPI (Layer 2 Testing API)
 *
 * Encapsulates StartGameUseCase (UC-001), ApplyMoveUseCase (UC-002), and
 * UndoRedoUseCase (UC-003) wired over the generic GameEngine so clean tests
 * never import production classes directly.
 */
export class GameUseCasesTestAPI {
  private engine?: GameEngine<FakeCell, FakeMove, FakeGameState>;
  private startUseCase?: StartGameUseCase<FakeCell, FakeMove, FakeGameState>;
  private applyMoveUseCase?: ApplyMoveUseCase<FakeCell, FakeMove, FakeGameState>;
  private undoRedoUseCase?: UndoRedoUseCase<FakeCell, FakeMove, FakeGameState>;
  private seededRules?: SeededFakeGameRules;
  private lastStartedState?: FakeGameState;
  private lastMoveOutcome?: MoveOutcome<FakeGameState>;
  private lastUndoAvailability?: { canUndo: boolean; canRedo: boolean };
  private capturedError?: Error;

  private constructor() {}

  public static create(): GameUseCasesTestAPI {
    return new GameUseCasesTestAPI();
  }

  public static statuses() {
    return GameStatus;
  }

  public static failureCodes() {
    return MoveFailureCode;
  }

  public givenEngineReadyWithSeed(
    seed: number = RandomMother.PRIMARY_SEED,
    undoMode: 'unlimited' | 'single' = 'unlimited',
  ): this {
    this.capturedError = undefined;
    this.lastStartedState = undefined;
    this.lastMoveOutcome = undefined;
    this.lastUndoAvailability = undefined;

    const random = new SeededRandom(seed);
    this.seededRules = new SeededFakeGameRules(random);
    const undoLimit =
      undoMode === 'single' ? UndoLimit.singleMove() : UndoLimit.unlimited();

    this.engine = new GameEngine<FakeCell, FakeMove, FakeGameState>({
      rules: this.seededRules,
      scoring: new FakeScoringPolicy(),
      random,
      undoLimit,
    });
    this.startUseCase = new StartGameUseCase(this.engine);
    this.applyMoveUseCase = new ApplyMoveUseCase(this.engine);
    this.undoRedoUseCase = new UndoRedoUseCase(this.engine);
    return this;
  }

  public async whenStartingFreshGame(targetScore?: number): Promise<this> {
    this.capturedError = undefined;
    try {
      const response = await this.requireStart().execute({
        initialState: GameStateMother.freshArena(targetScore),
      });
      this.lastStartedState = response.state;
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public async whenStartingWithAlreadyFinishedState(): Promise<this> {
    this.capturedError = undefined;
    try {
      const finishedState = createFakeGameState({
        board: BoardMother.aRadius2Board(),
        status: GameStatus.WON,
      });
      const response = await this.requireStart().execute({
        initialState: finishedState,
      });
      this.lastStartedState = response.state;
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public async whenApplyingMove(
    q: number,
    r: number,
    id: string,
    value: number,
  ): Promise<this> {
    this.capturedError = undefined;
    try {
      this.lastMoveOutcome = await this.requireApply().execute({
        move: GameStateMother.moveAt(q, r, id, value),
      });
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public async whenUndoingMove(): Promise<this> {
    this.capturedError = undefined;
    try {
      const response = await this.requireUndoRedo().execute({
        direction: HistoryDirection.UNDO,
      });
      this.lastMoveOutcome = response.outcome;
      this.lastUndoAvailability = {
        canUndo: response.canUndo,
        canRedo: response.canRedo,
      };
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public async whenRedoingMove(): Promise<this> {
    this.capturedError = undefined;
    try {
      const response = await this.requireUndoRedo().execute({
        direction: HistoryDirection.REDO,
      });
      this.lastMoveOutcome = response.outcome;
      this.lastUndoAvailability = {
        canUndo: response.canUndo,
        canRedo: response.canRedo,
      };
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenNextRandomDrawFails(): this {
    if (!this.seededRules) {
      throw new Error('Seeded rules not configured');
    }
    this.seededRules.armRandomFailureOnNextMove();
    return this;
  }

  public get startedStatus(): GameStatus | undefined {
    return this.lastStartedState?.status;
  }

  public get startedScore(): number | undefined {
    return this.lastStartedState?.score;
  }

  public get lastOutcomeSucceeded(): boolean | undefined {
    return this.lastMoveOutcome?.success;
  }

  public get lastFailureCode(): MoveFailureCode | undefined {
    return this.lastMoveOutcome?.failureReason?.code;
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

  public get currentRollTag(): string | undefined {
    return this.requireEngine().getState().extraFlag;
  }

  public get reportedCanUndo(): boolean | undefined {
    return this.lastUndoAvailability?.canUndo;
  }

  public get reportedCanRedo(): boolean | undefined {
    return this.lastUndoAvailability?.canRedo;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  private requireEngine(): GameEngine<FakeCell, FakeMove, FakeGameState> {
    if (!this.engine) throw new Error('Engine not configured');
    return this.engine;
  }

  private requireStart(): StartGameUseCase<FakeCell, FakeMove, FakeGameState> {
    if (!this.startUseCase) throw new Error('StartGameUseCase not configured');
    return this.startUseCase;
  }

  private requireApply(): ApplyMoveUseCase<FakeCell, FakeMove, FakeGameState> {
    if (!this.applyMoveUseCase) throw new Error('ApplyMoveUseCase not configured');
    return this.applyMoveUseCase;
  }

  private requireUndoRedo(): UndoRedoUseCase<FakeCell, FakeMove, FakeGameState> {
    if (!this.undoRedoUseCase) throw new Error('UndoRedoUseCase not configured');
    return this.undoRedoUseCase;
  }
}
