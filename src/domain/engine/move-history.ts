import type { BaseGameState } from '../rules/game-state';
import type { MoveRecord } from './move-record';
import { UndoLimit } from './undo-limit';

/**
 * MoveHistory<TMove, TState> (Entity inside Aggregate - DDD / Caretaker - GoF Memento)
 *
 * Manages the undo and redo stacks of MoveRecord mementos according to an
 * injected UndoLimit policy.
 *
 * Invariants:
 * - Recording a new move always clears the redo stack.
 * - Undo stack length never exceeds the configured UndoLimit.
 * - When UndoLimit is disabled (0), no entries are retained in the undo stack.
 * - popUndo() moves the top undo entry onto redoStack; popRedo() reverses it.
 */
// Constraint `TState extends BaseGameState<unknown>` guarantees every stored
// memento holds a valid game state snapshot.
export class MoveHistory<TMove, TState extends BaseGameState<unknown>> {
  private readonly undoStack: MoveRecord<TMove, TState>[] = [];
  private readonly redoStack: MoveRecord<TMove, TState>[] = [];
  private readonly undoLimit: UndoLimit;

  public constructor(undoLimit: UndoLimit = UndoLimit.unlimited()) {
    this.undoLimit = undoLimit;
  }

  /**
   * Records a newly executed move, discarding any redo branch and enforcing
   * the configured UndoLimit capacity.
   */
  public record(entry: MoveRecord<TMove, TState>): void {
    this.redoStack.length = 0;

    if (this.undoLimit.isDisabled()) {
      return;
    }

    this.undoStack.push(entry);

    while (this.undoLimit.exceedsCapacity(this.undoStack.length)) {
      this.undoStack.shift();
    }
  }

  /**
   * Pops the most recent move from the undo stack and pushes it onto the redo stack.
   */
  public popUndo(): MoveRecord<TMove, TState> | undefined {
    const entry = this.undoStack.pop();
    if (!entry) {
      return undefined;
    }
    this.redoStack.push(entry);
    return entry;
  }

  /**
   * Pops the most recently undone move from the redo stack and pushes it back
   * onto the undo stack.
   */
  public popRedo(): MoveRecord<TMove, TState> | undefined {
    const entry = this.redoStack.pop();
    if (!entry) {
      return undefined;
    }
    this.undoStack.push(entry);
    return entry;
  }

  /**
   * Clears both undo and redo stacks (e.g. when starting a fresh session).
   */
  public clear(): void {
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public get undoCount(): number {
    return this.undoStack.length;
  }

  public get redoCount(): number {
    return this.redoStack.length;
  }

  public get limit(): UndoLimit {
    return this.undoLimit;
  }
}
