import {
  createRandomSnapshot,
  MoveFailureCode,
  MoveFailureReason,
  MoveHistory,
  MoveRecord,
  UndoLimit,
} from '../../../src/domain/engine';
import type { ScoreResult } from '../../../src/domain/rules/iscoring-policy';
import type { FakeGameState, FakeMove } from '../fake-game-state';
import { GameStateMother } from './game-state-mother';

const ZERO_SCORE_RESULT: ScoreResult = Object.freeze({
  pointsEarned: 0,
  newTotalScore: 0,
  multiplier: 1,
  breakdown: Object.freeze({}),
});

/**
 * MoveHistoryTestAPI (Layer 2 Testing API)
 *
 * Encapsulates MoveHistory and engine Value Objects (UndoLimit, RandomSnapshot,
 * MoveFailureReason, MoveRecord) so clean tests remain decoupled from src/**.
 */
export class MoveHistoryTestAPI {
  private history?: MoveHistory<FakeMove, FakeGameState>;
  private lastPoppedRecord?: MoveRecord<FakeMove, FakeGameState>;
  private capturedError?: Error;
  private valueObjectsEqual?: boolean;

  private constructor() {}

  public static create(): MoveHistoryTestAPI {
    return new MoveHistoryTestAPI();
  }

  public givenUnlimitedHistory(): this {
    this.capturedError = undefined;
    this.history = new MoveHistory<FakeMove, FakeGameState>(UndoLimit.unlimited());
    return this;
  }

  public givenSingleMoveHistory(): this {
    this.capturedError = undefined;
    this.history = new MoveHistory<FakeMove, FakeGameState>(UndoLimit.singleMove());
    return this;
  }

  public givenDisabledHistory(): this {
    this.capturedError = undefined;
    this.history = new MoveHistory<FakeMove, FakeGameState>(UndoLimit.disabled());
    return this;
  }

  public whenCreatingUndoLimit(steps: number): this {
    this.capturedError = undefined;
    try {
      UndoLimit.of(steps);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingRandomSnapshot(value: number): this {
    this.capturedError = undefined;
    try {
      createRandomSnapshot(value);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingFailureReasonWithMessage(message: string): this {
    this.capturedError = undefined;
    try {
      MoveFailureReason.of(MoveFailureCode.INVALID_MOVE, message);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenComparingIdenticalUndoLimits(steps: number): this {
    this.valueObjectsEqual = UndoLimit.of(steps).equals(UndoLimit.of(steps));
    return this;
  }

  public whenComparingIdenticalRandomSnapshots(value: number): this {
    this.valueObjectsEqual =
      createRandomSnapshot(value).value === createRandomSnapshot(value).value;
    return this;
  }

  public whenRecordingMove(
    label: string,
    randomBefore?: number,
    randomAfter?: number,
  ): this {
    const beforeState = GameStateMother.freshArena();
    const afterState = GameStateMother.freshArena();
    const record = MoveRecord.create<FakeMove, FakeGameState>({
      move: GameStateMother.moveAt(0, 0, label, 10),
      beforeState,
      afterState,
      events: [],
      scoreResult: ZERO_SCORE_RESULT,
      randomBefore: randomBefore !== undefined ? createRandomSnapshot(randomBefore) : undefined,
      randomAfter: randomAfter !== undefined ? createRandomSnapshot(randomAfter) : undefined,
    });
    this.requireHistory().record(record);
    return this;
  }

  public whenUndoing(): this {
    this.lastPoppedRecord = this.requireHistory().popUndo();
    return this;
  }

  public whenRedoing(): this {
    this.lastPoppedRecord = this.requireHistory().popRedo();
    return this;
  }

  public whenClearingHistory(): this {
    this.requireHistory().clear();
    return this;
  }

  public get canUndo(): boolean {
    return this.requireHistory().canUndo();
  }

  public get canRedo(): boolean {
    return this.requireHistory().canRedo();
  }

  public get undoCount(): number {
    return this.requireHistory().undoCount;
  }

  public get redoCount(): number {
    return this.requireHistory().redoCount;
  }

  public get lastPoppedMoveId(): string | undefined {
    return this.lastPoppedRecord?.move.cell.id;
  }

  public get lastPoppedRandomBefore(): number | undefined {
    return this.lastPoppedRecord?.randomBefore?.value;
  }

  public get lastPoppedRandomAfter(): number | undefined {
    return this.lastPoppedRecord?.randomAfter?.value;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  public get areValueObjectsEqual(): boolean | undefined {
    return this.valueObjectsEqual;
  }

  private requireHistory(): MoveHistory<FakeMove, FakeGameState> {
    if (!this.history) {
      throw new Error('MoveHistory not configured');
    }
    return this.history;
  }
}
