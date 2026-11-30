import type { GenericBoardCellEntry } from '../board/iboard';
import type { IBoardShape } from '../topology/board-shape';
import type { ICoord } from '../topology/icoord';
import { createLevelGoal, type LevelGoal } from './level-goal';
import { createLevelId, levelIdKey, type LevelId } from './level-id';

export interface LevelParams<TCell, TPiece, TCoord extends ICoord> {
  readonly id: LevelId;
  readonly shape: IBoardShape<TCoord>;
  readonly initialCells?: readonly GenericBoardCellEntry<TCell, TCoord>[];
  readonly pieces?: readonly TPiece[];
  readonly goals?: readonly LevelGoal[];
}

/**
 * Level<TCell, TPiece, TCoord>
 *
 * Geometry- and variant-agnostic immutable blueprint for a playable level
 * (e.g. Hexa Fit, Hexa Sort, or any future level-based variant).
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
    const validatedId = createLevelId(params.id.variantId, params.id.levelIndex);
    const idText = levelIdKey(validatedId);
    const initialCells = params.initialCells ? [...params.initialCells] : [];
    const pieces = params.pieces ? [...params.pieces] : [];
    const goals = (params.goals ?? []).map((goal) => createLevelGoal(goal.type, goal.targetCount));

    if (pieces.length === 0 && goals.length === 0) {
      throw new Error(
        `Level ${idText} must define at least one piece or at least one goal.`,
      );
    }

    const seenKeys = new Set<string>();
    for (const entry of initialCells) {
      if (!params.shape.contains(entry.coord)) {
        throw new Error(
          `Level ${idText} initial cell ${entry.coord.toString()} is outside the board shape.`,
        );
      }
      if (seenKeys.has(entry.coord.key)) {
        throw new Error(
          `Level ${idText} contains duplicate initial cell at ${entry.coord.toString()}.`,
        );
      }
      seenKeys.add(entry.coord.key);
    }

    this.id = validatedId;
    this.shape = params.shape;
    this.initialCells = Object.freeze(initialCells);
    this.pieces = Object.freeze(pieces);
    this.goals = Object.freeze(goals);
    Object.freeze(this);
  }
}
