import type { IBoardShape } from './board-shape';
import type { ICoord } from './icoord';
import type { ITopology } from './itopology';

/**
 * IGridGeometryFactory<TCoord, TDirection> (GoF Abstract Factory)
 *
 * Produces a coherent geometry family (topology + regular/custom board shapes)
 * for any grid type (hexagonal, triangular, square) so BoardBuilder can assemble
 * valid boards without ever mixing incompatible shapes and topologies.
 */
// Constraint `TCoord extends ICoord` guarantees produced shapes work with generic Board.
export interface IGridGeometryFactory<TCoord extends ICoord, TDirection> {
  createTopology(): ITopology<TCoord, TDirection>;
  createRegularShape(radius: number): IBoardShape<TCoord>;
  createCustomShape(coords: Iterable<TCoord>): IBoardShape<TCoord>;
}
