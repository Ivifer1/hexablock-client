import type { GenericBoardCellEntry } from '../board/iboard';
import type { IBoardShape } from '../topology/board-shape';
import type { ICoord } from '../topology/icoord';
import type { LevelGoal } from './level-goal';
import type { LevelId } from './level-id';

export interface LevelParams<TCell, TPiece, TCoord extends ICoord> {
  readonly id: LevelId;
  readonly shape: IBoardShape<TCoord>;
  readonly initialCells?: readonly GenericBoardCellEntry<TCell, TCoord>[];
  readonly pieces?: readonly TPiece[];
  readonly goals?: readonly LevelGoal[];
}

/**
 * Level<TCell, TPiece, TCoord> (Aggregate Root - DDD)
 *
 * Geometry- and variant-agnostic immutable blueprint for a playable level
 * (e.g. Hexa Fit, Hexa Sort, or any future level-based variant).
 *
 * Invariants:
 * 1. Uniquely identified by LevelId (VariantId + LevelIndex).
 * 2. Every initialCell coordinate must lie inside shape and be unique.
 * 3. A level must define at least one piece or at least one goal.
 * 4. Strictly immutable after construction (Object.freeze).
 */
// Constraint `TCoord extends ICoord` guarantees initialCells can be indexed
// and validated against any grid geometry (hexagonal, triangular, square).
export class Level<TCell, TPiece, TCoord extends ICoord> {
  public readonly id: LevelId;
  public readonly shape: IBoardShape<TCoord>;
  public readonly initialCells: readonly GenericBoardCellEntry<TCell, TCoord>[];
  public readonly pieces: readonly TPiece[];
  public readonly goals: readonly LevelGoal[];

  public constructor(params: LevelParams<TCell, TPiece, TCoord>) {
    const initialCells = params.initialCells ? [...params.initialCells] : [];
    const pieces = params.pieces ? [...params.pieces] : [];
    const goals = params.goals ? [...params.goals] : [];

    if (pieces.length === 0 && goals.length === 0) {
      throw new Error(
        `Level ${params.id.key} must define at least one piece or at least one goal.`,
      );
    }

    const seenKeys = new Set<string>();
    for (const entry of initialCells) {
      if (!params.shape.contains(entry.coord)) {
        throw new Error(
          `Level ${params.id.key} initial cell ${entry.coord.toString()} is outside the board shape.`,
        );
      }
      if (seenKeys.has(entry.coord.key)) {
        throw new Error(
          `Level ${params.id.key} contains duplicate initial cell at ${entry.coord.toString()}.`,
        );
      }
      seenKeys.add(entry.coord.key);
    }

    this.id = params.id;
    this.shape = params.shape;
    this.initialCells = Object.freeze(initialCells);
    this.pieces = Object.freeze(pieces);
    this.goals = Object.freeze(goals);
    Object.freeze(this);
  }
}
