import type { GenericBoardCellQuery, IBoard } from '../../board/iboard';
import type { ICoord } from '../../topology/icoord';

/**
 * IMergeSlideGeometryStrategy<TCoord, TDirection> (GoF Strategy)
 *
 * Geometry-agnostic contract for enumerating all valid slide directions and
 * partitioning a board into ordered lines (from leading edge backward) along
 * any slide direction.
 */
export interface IMergeSlideGeometryStrategy<TCoord extends ICoord, TDirection> {
  getDirections(): readonly TDirection[];

  getSlideLines<TCell>(
    board: IBoard<TCell, TCoord, TDirection>,
    direction: TDirection,
  ): readonly (readonly GenericBoardCellQuery<TCell, TCoord>[])[];
}
