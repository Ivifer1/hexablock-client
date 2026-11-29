/**
 * Semantic failure codes emitted when the game engine rejects a player action.
 */
export enum MoveFailureCode {
  INVALID_MOVE = 'INVALID_MOVE',
  GAME_ALREADY_FINISHED = 'GAME_ALREADY_FINISHED',
  NOTHING_TO_UNDO = 'NOTHING_TO_UNDO',
  NOTHING_TO_REDO = 'NOTHING_TO_REDO',
}

/**
 * MoveFailureReason (Value Object - DDD)
 *
 * Represents an immutable, self-validating reason why a move or history
 * transition was rejected by the GameEngine.
 *
 * Invariants:
 * - message must be a non-empty, non-whitespace string.
 * - Immutable after construction (Object.freeze).
 */
export class MoveFailureReason {
  public readonly code: MoveFailureCode;
  public readonly message: string;

  private constructor(code: MoveFailureCode, message: string) {
    this.code = code;
    this.message = message;
    Object.freeze(this);
  }

  public static of(code: MoveFailureCode, message: string): MoveFailureReason {
    const normalized = message.trim();
    if (normalized.length === 0) {
      throw new Error('MoveFailureReason message must not be empty');
    }
    return new MoveFailureReason(code, normalized);
  }

  public static invalidMove(detail?: string): MoveFailureReason {
    const message = detail ? `Invalid move: ${detail}` : 'Invalid move';
    return MoveFailureReason.of(MoveFailureCode.INVALID_MOVE, message);
  }

  public static gameAlreadyFinished(): MoveFailureReason {
    return MoveFailureReason.of(
      MoveFailureCode.GAME_ALREADY_FINISHED,
      'Cannot apply move: game is already finished',
    );
  }

  public static nothingToUndo(): MoveFailureReason {
    return MoveFailureReason.of(MoveFailureCode.NOTHING_TO_UNDO, 'Nothing to undo');
  }

  public static nothingToRedo(): MoveFailureReason {
    return MoveFailureReason.of(MoveFailureCode.NOTHING_TO_REDO, 'Nothing to redo');
  }

  public equals(other: MoveFailureReason | null | undefined): boolean {
    if (!other) return false;
    return this.code === other.code && this.message === other.message;
  }

  public toString(): string {
    return `MoveFailureReason(${this.code}: ${this.message})`;
  }
}
