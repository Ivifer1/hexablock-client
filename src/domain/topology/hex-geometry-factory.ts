import { BoardShape, IBoardShape } from './board-shape';
import type { HexCoord } from './hex-coord';
import type { HexDirection } from './hex-direction';
import { HexTopology } from './hex-topology';
import type { IGridGeometryFactory } from './igrid-geometry-factory';
import type { ITopology } from './itopology';

/**
 * HexGeometryFactory (Concrete Abstract Factory - GoF)
 *
 * Produces hexagonal board shapes and HexTopology instances as a coherent
 * geometry family consumed by BoardBuilder and HexBoardBuilder.
 */
export class HexGeometryFactory
  implements IGridGeometryFactory<HexCoord, HexDirection>
{
  public createTopology(): ITopology<HexCoord, HexDirection> {
    return new HexTopology();
  }

  public createRegularShape(radius: number): IBoardShape<HexCoord> {
    return BoardShape.hexagonal(radius);
  }

  public createCustomShape(coords: Iterable<HexCoord>): IBoardShape<HexCoord> {
    return BoardShape.fromCoords(coords);
  }
}
