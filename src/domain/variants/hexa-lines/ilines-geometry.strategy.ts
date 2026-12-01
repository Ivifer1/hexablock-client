import type { GenericBoardCellQuery, IBoard } from '../../board/iboard';
import type { ICoord } from '../../topology/icoord';

/**
 * ILinesGeometryStrategy<TCoord, TDirection> (GoF Strategy)
 *
 * Abstracts geometry-specific operations for Lines variants so the exact same
 * rules, line detector, and scoring policy work unchanged across hexagonal,
 * triangular, or square grids (OCP).
 */
export interface ILinesGeometryStrategy<TCoord extends ICoord, TDirection> {
  /**
   * Translates a piece's relative coordinates onto the board using `anchor`.
   */
  translatePiece(anchor: TCoord, relativeCoords: readonly TCoord[]): readonly TCoord[];

  /**
   * Rotates a piece's relative coordinates by one clockwise step (e.g. 60° on hex grids).
   */
  rotatePiece(relativeCoords: readonly TCoord[]): readonly TCoord[];

  /**
   * Enumerates every full line on the board that can be completed and cleared.
   */
  getAllLines<TCell>(
    board: IBoard<TCell, TCoord, TDirection>,
  ): readonly (readonly GenericBoardCellQuery<TCell, TCoord>[])[];
}
