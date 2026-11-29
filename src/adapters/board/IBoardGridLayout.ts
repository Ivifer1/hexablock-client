import type { BoardBounds, Point2D } from '../../application/value-objects/board-view.dto';
import type { ICoord } from '../../domain/topology/icoord';

/**
 * IBoardGridLayout<TCoord> (GoF Bridge Implementor / Strategy - Adapters Layer)
 *
 * Geometry-agnostic 2D projection contract that translates logical board
 * coordinates into 2D centers, polygon vertices, bounding boxes, and inverse
 * pointer hit-testing. Swapping HexGridLayout for TriangleGridLayout or
 * SquareGridLayout requires zero changes to BoardPresenter or UI views.
 */
export interface IBoardGridLayout<TCoord extends ICoord> {
  readonly geometryId: string;

  /**
   * Projects a logical coordinate to its 2D center in board space.
   */
  coordToCenter(coord: TCoord, cellSize: number): Point2D;

  /**
   * Returns the ordered polygon vertices for the given coordinate in board space.
   * `insetRatio` (0 < insetRatio <= 1) shrinks the polygon around its center to
   * leave a clean visual gap between adjacent cells.
   */
  getCellVertices(coord: TCoord, cellSize: number, insetRatio?: number): readonly Point2D[];

  /**
   * Resolves a 2D point in board space back to a valid logical coordinate,
   * or `undefined` if the point lies outside `validCoords`.
   */
  pointToCoord(
    point: Point2D,
    cellSize: number,
    validCoords: readonly TCoord[],
  ): TCoord | undefined;

  /**
   * Computes the tight axis-aligned bounding box covering all given coordinates.
   */
  computeBounds(coords: readonly TCoord[], cellSize: number): BoardBounds;
}
