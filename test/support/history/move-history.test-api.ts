import {
  createRandomSnapshot,
  MoveFailureCode,
  MoveFailureReason,
  MoveHistory,
  UndoLimit,
} from '../../../src/domain/engine';
import type { FakeGameState, FakeMove } from '../../_support/fake-game-state';
import { MoveHistoryMother } from './move-history.mother';

export class MoveHistoryTestAPI {
  private history?: MoveHistory<FakeMove, FakeGameState>;
  private lastPoppedMove?: string;
  private lastPoppedRandomBefore?: number;
  private lastPoppedRandomAfter?: number;
  private capturedError?: Error;
  private valueObjectsEqual?: boolean;
  private undoLimitCandidate = 0;
  private randomSnapshotCandidate = 0;
  private failureMessage = '';
  private moveCandidate = '';
  private randomBeforeCandidate?: number;
  private randomAfterCandidate?: number;

  public static create(): MoveHistoryTestAPI {
    return new MoveHistoryTestAPI();
  }

  public givenUnlimitedHistory(): this {
    this.capturedError = undefined;
    this.history = new MoveHistory(UndoLimit.unlimited());
    return this;
  }

  public givenSingleMoveHistory(): this {
    this.capturedError = undefined;
    this.history = new MoveHistory(UndoLimit.singleMove());
    return this;
  }

  public givenDisabledHistory(): this {
    this.capturedError = undefined;
    this.history = new MoveHistory(UndoLimit.disabled());
    return this;
  }

  public givenMoveCandidate(label: string): this {
    this.moveCandidate = label;
    return this;
  }

  public givenMoveWithRandomSnapshots(label: string, before: number, after: number): this {
    this.moveCandidate = label;
    this.randomBeforeCandidate = before;
    this.randomAfterCandidate = after;
    return this;
  }

  public givenTwoMovesWithAnUndoneMoveAndANewMoveReady(): this {
    this.givenUnlimitedHistory();
    this.recordMove('first-move');
    this.recordMove('second-move');
    this.requireHistory().popUndo();
    this.moveCandidate = 'branch-move';
    return this;
  }

  public givenMoveWithItsRandomnessRecorded(): this {
    this.givenUnlimitedHistory();
    this.requireHistory().record(MoveHistoryMother.moveRecord('opening-move', 111, 222));
    return this;
  }

  public givenHistoryAtItsOneMoveLimit(): this {
    this.givenSingleMoveHistory();
    this.recordMove('first-move');
    this.recordMove('second-move');
    return this;
  }

  public givenHistoryWithUndoDisabled(): this {
    this.givenDisabledHistory();
    this.recordMove('first-move');
    this.recordMove('second-move');
    this.moveCandidate = 'another-move';
    return this;
  }

  public givenHistoryWithUndoAndRedoAvailable(): this {
    this.givenUnlimitedHistory();
    this.recordMove('first-move');
    this.recordMove('second-move');
    this.requireHistory().popUndo();
    return this;
  }

  public givenUndoLimitCandidate(value: number): this {
    this.undoLimitCandidate = value;
    return this;
  }

  public givenRandomSnapshotCandidate(value: number): this {
    this.randomSnapshotCandidate = value;
    return this;
  }

  public givenFailureMessage(message: string): this {
    this.failureMessage = message;
    return this;
  }

  public givenUndoLimitForComparison(value: number): this {
    this.undoLimitCandidate = value;
    return this;
  }

  public givenRandomSnapshotForComparison(value: number): this {
    this.randomSnapshotCandidate = value;
    return this;
  }

  public whenRecordingMove(): this {
    return this.whenRecordingPreparedMove();
  }

  public whenRecordingPreparedMove(): this {
    this.recordMove(this.moveCandidate, this.randomBeforeCandidate, this.randomAfterCandidate);
    return this;
  }

  public whenUndoing(): this {
    const record = this.requireHistory().popUndo();
    this.lastPoppedMove = record?.move.cell.id;
    this.lastPoppedRandomBefore = record?.randomBefore?.value;
    this.lastPoppedRandomAfter = record?.randomAfter?.value;
    return this;
  }

  public whenRedoing(): this {
    const record = this.requireHistory().popRedo();
    this.lastPoppedMove = record?.move.cell.id;
    this.lastPoppedRandomBefore = record?.randomBefore?.value;
    this.lastPoppedRandomAfter = record?.randomAfter?.value;
    return this;
  }

  public whenUndoingAndRedoing(): this {
    this.whenUndoing();
    this.whenRedoing();
    return this;
  }

  public whenUndoingTheMostRecentMove(): this {
    return this.whenUndoing();
  }

  public whenClearingHistory(): this {
    this.requireHistory().clear();
    return this;
  }

  public whenCreatingUndoLimit(): this {
    this.capture(() => { UndoLimit.of(this.undoLimitCandidate); });
    return this;
  }

  public whenCreatingRandomSnapshot(): this {
    this.capture(() => { createRandomSnapshot(this.randomSnapshotCandidate); });
    return this;
  }

  public whenCreatingFailureReason(): this {
    this.capture(() => { MoveFailureReason.of(MoveFailureCode.INVALID_MOVE, this.failureMessage); });
    return this;
  }

  public whenComparingUndoLimits(): this {
    this.valueObjectsEqual = UndoLimit.of(this.undoLimitCandidate).equals(
      UndoLimit.of(this.undoLimitCandidate),
    );
    return this;
  }

  public whenComparingRandomSnapshots(): this {
    this.valueObjectsEqual = createRandomSnapshot(this.randomSnapshotCandidate).value ===
      createRandomSnapshot(this.randomSnapshotCandidate).value;
    return this;
  }

  public thenUndoIsAvailable(): this {
    expect(this.requireHistory().canUndo()).toBe(true);
    return this;
  }

  public thenUndoIsUnavailable(): this {
    expect(this.requireHistory().canUndo()).toBe(false);
    return this;
  }

  public thenRedoIsAvailable(): this {
    expect(this.requireHistory().canRedo()).toBe(true);
    return this;
  }

  public thenRedoIsUnavailable(): this {
    expect(this.requireHistory().canRedo()).toBe(false);
    return this;
  }

  public thenUndoCountIs(count: number): this {
    expect(this.requireHistory().undoCount).toBe(count);
    return this;
  }

  public thenRedoCountIs(count: number): this {
    expect(this.requireHistory().redoCount).toBe(count);
    return this;
  }

  public thenLastUndoneMoveIs(label: string): this {
    expect(this.lastPoppedMove).toBe(label);
    return this;
  }

  public thenLastMoveRandomSnapshotsAre(before: number, after: number): this {
    expect(this.lastPoppedRandomBefore).toBe(before);
    expect(this.lastPoppedRandomAfter).toBe(after);
    return this;
  }

  public thenInputIsRejectedWith(message: RegExp): this {
    expect(this.capturedError?.message).toMatch(message);
    return this;
  }

  public thenValueObjectsAreEqual(): this {
    expect(this.valueObjectsEqual).toBe(true);
    return this;
  }

  public thenTheNewMoveCanBeUndoneAndThePreviousBranchCannotBeRestored(): this {
    expect(this.requireHistory().canUndo()).toBe(true);
    expect(this.requireHistory().canRedo()).toBe(false);
    expect(this.requireHistory().undoCount).toBe(2);
    expect(this.requireHistory().redoCount).toBe(0);
    return this;
  }

  public thenTheMoveAndRandomnessAreRestored(): this {
    expect(this.lastPoppedMove).toBe('opening-move');
    expect(this.lastPoppedRandomBefore).toBe(111);
    expect(this.lastPoppedRandomAfter).toBe(222);
    expect(this.requireHistory().undoCount).toBe(1);
    expect(this.requireHistory().redoCount).toBe(0);
    return this;
  }

  public thenOnlyTheMostRecentMoveCanBeRestored(): this {
    expect(this.lastPoppedMove).toBe('second-move');
    expect(this.requireHistory().canUndo()).toBe(false);
    expect(this.requireHistory().canRedo()).toBe(true);
    expect(this.requireHistory().undoCount).toBe(0);
    expect(this.requireHistory().redoCount).toBe(1);
    return this;
  }

  public thenUndoAndRedoAreUnavailable(): this {
    expect(this.requireHistory().canUndo()).toBe(false);
    expect(this.requireHistory().canRedo()).toBe(false);
    expect(this.requireHistory().undoCount).toBe(0);
    return this;
  }

  public thenNoMovesCanBeRestored(): this {
    expect(this.requireHistory().canUndo()).toBe(false);
    expect(this.requireHistory().canRedo()).toBe(false);
    expect(this.requireHistory().undoCount).toBe(0);
    expect(this.requireHistory().redoCount).toBe(0);
    return this;
  }

  private capture(operation: () => void): void {
    this.capturedError = undefined;
    try {
      operation();
    } catch (error) {
      this.capturedError = error as Error;
    }
  }

  private requireHistory(): MoveHistory<FakeMove, FakeGameState> {
    if (!this.history) {
      throw new Error('Move history has not been given.');
    }
    return this.history;
  }

  private recordMove(label: string, before?: number, after?: number): void {
    this.requireHistory().record(MoveHistoryMother.moveRecord(label, before, after));
  }
}
