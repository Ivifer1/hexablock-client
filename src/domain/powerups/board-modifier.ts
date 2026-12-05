import type { IBoard } from '../board/iboard';
import type { ICoord } from '../topology/icoord';

/**
 * IBoardModifier<TCell, TCoord, TDirection> (GoF Strategy / Decorator)
 *
 * Variant-agnostic contract for applying structural or hazard modifications
 * to any IBoard (e.g. blocked/frozen cells, boss obstacles, bonus zones).
 * Any HexaBlock mode can compose and apply board modifiers at round/level start.
 */
export interface IBoardModifier<TCell, TCoord extends ICoord, TDirection> {
  readonly id: string;
  apply(board: IBoard<TCell, TCoord, TDirection>): IBoard<TCell, TCoord, TDirection>;
}

/**
 * Generic board modifier that marks a set of coordinates using a variant-supplied
 * blocked-cell factory. Works on any grid topology (hex, square, triangular).
 */
export class BlockedCellsBoardModifier<TCell, TCoord extends ICoord, TDirection>
  implements IBoardModifier<TCell, TCoord, TDirection>
{
  public readonly id: string;

  public constructor(
    private readonly coords: readonly TCoord[],
    private readonly createBlockedCell: () => TCell,
    id = 'blocked_cells',
  ) {
    this.id = id;
  }

  public apply(
    board: IBoard<TCell, TCoord, TDirection>,
  ): IBoard<TCell, TCoord, TDirection> {
    let nextBoard = board;
    for (const coord of this.coords) {
      if (nextBoard.hasCell(coord)) {
        nextBoard = nextBoard.setCell(coord, this.createBlockedCell());
      }
    }
    return nextBoard;
  }
}

/**
 * Composes multiple IBoardModifier strategies sequentially on any IBoard.
 */
export class CompositeBoardModifier<TCell, TCoord extends ICoord, TDirection>
  implements IBoardModifier<TCell, TCoord, TDirection>
{
  public readonly id = 'composite_board_modifier';

  public constructor(
    private readonly modifiers: readonly IBoardModifier<TCell, TCoord, TDirection>[],
  ) {}

  public apply(
    board: IBoard<TCell, TCoord, TDirection>,
  ): IBoard<TCell, TCoord, TDirection> {
    return this.modifiers.reduce((acc, mod) => mod.apply(acc), board);
  }
}
