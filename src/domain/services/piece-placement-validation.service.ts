import type { IBoard } from '../board/iboard';
import type { ICoord } from '../topology/icoord';

/**
 * PiecePlacementValidationService<TCell, TCoord, TDirection> (Domain Service - DDD)
 *
 * Stateless, geometry-agnostic domain service with a single public method (`execute`)
 * that coordinates IBoard, IBoardShape, and BoardCell/ICellState to validate whether
 * a piece footprint (set of target coordinates) fits completely inside the board
 * with no out-of-bounds cells, no duplicate coordinates, and no occupied overlaps.
 *
 * Shared across placement-based variants (e.g. FR-004, FR-009, FR-014) and any
 * grid geometry implementing ICoord (hexagonal, triangular, square).
 */
export class PiecePlacementValidationService<
  TCell,
  TCoord extends ICoord,
  TDirection,
> {
  /**
   * Returns true if and only if targetCoords is non-empty, contains no duplicate
   * positions, and every coordinate exists inside board in an empty cell state.
   */
  public execute(
    board: IBoard<TCell, TCoord, TDirection>,
    targetCoords: readonly TCoord[],
  ): boolean {
    if (targetCoords.length === 0) {
      return false;
    }

    const seenKeys = new Set<string>();
    for (const coord of targetCoords) {
      if (seenKeys.has(coord.key) || !board.isEmpty(coord)) {
        return false;
      }
      seenKeys.add(coord.key);
    }

    return true;
  }
}
