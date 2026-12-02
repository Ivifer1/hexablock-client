import type { GenericBoardCellEntry } from '../board/iboard';
import type { LevelIndex } from '../progress/level-index';
import type { VariantId } from '../progress/variant-id';
import type { IBoardShape } from '../topology/board-shape';
import type { ICoord } from '../topology/icoord';
import { Level } from './level';
import { createLevelGoal, type LevelGoal } from './level-goal';
import { createLevelId, type LevelId } from './level-id';

/**
 * LevelBuilder<TCell, TPiece, TCoord> (GoF Builder)
 *
 * Fluent step-by-step builder for assembling immutable Level blueprints
 * from configuration data or tests (figure, initial cells, pieces, and goals).
 */
export class LevelBuilder<TCell, TPiece, TCoord extends ICoord> {
  private id?: LevelId;
  private shape?: IBoardShape<TCoord>;
  private readonly initialCells: GenericBoardCellEntry<TCell, TCoord>[] = [];
  private readonly pieces: TPiece[] = [];
  private readonly goals: LevelGoal[] = [];

  private constructor() {}

  public static create<TCell, TPiece, TCoord extends ICoord>(): LevelBuilder<
    TCell,
    TPiece,
    TCoord
  > {
    return new LevelBuilder<TCell, TPiece, TCoord>();
  }

  public withId(variantId: VariantId, levelIndex: LevelIndex): this {
    this.id = createLevelId(variantId, levelIndex);
    return this;
  }

  public withLevelId(id: LevelId): this {
    this.id = createLevelId(id.variantId, id.levelIndex);
    return this;
  }

  public withShape(shape: IBoardShape<TCoord>): this {
    this.shape = shape;
    return this;
  }

  public withInitialCell(coord: TCoord, content: TCell): this {
    this.initialCells.push(Object.freeze({ coord, content }));
    return this;
  }

  public withPiece(piece: TPiece): this {
    this.pieces.push(piece);
    return this;
  }

  public withPieces(pieces: Iterable<TPiece>): this {
    for (const piece of pieces) {
      this.pieces.push(piece);
    }
    return this;
  }

  public withGoal(goal: LevelGoal): this {
    this.goals.push(createLevelGoal(goal.type, goal.targetCount));
    return this;
  }

  public build(): Level<TCell, TPiece, TCoord> {
    if (!this.id) {
      throw new Error('LevelBuilder requires a LevelId before calling build().');
    }
    if (!this.shape) {
      throw new Error('LevelBuilder requires a board shape before calling build().');
    }

    return new Level<TCell, TPiece, TCoord>({
      id: this.id,
      shape: this.shape,
      initialCells: this.initialCells,
      pieces: this.pieces,
      goals: this.goals,
    });
  }
}
