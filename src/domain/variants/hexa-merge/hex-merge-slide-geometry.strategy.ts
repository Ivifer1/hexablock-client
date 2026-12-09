import type { GenericBoardCellQuery, IBoard } from '../../board/iboard';
import type { HexCoord } from '../../topology/hex-coord';
import { HexDirection, HexDirections } from '../../topology/hex-direction';
import type { IMergeSlideGeometryStrategy } from './imerge-slide-geometry.strategy';

/**
 * HexMergeSlideGeometryStrategy (GoF Strategy)
 *
 * Partitions any hexagonal board into disjoint slide lines for each of the
 * 6 HexDirections, ordered from the leading edge backward using IBoard.getLine.
 */
export class HexMergeSlideGeometryStrategy
  implements IMergeSlideGeometryStrategy<HexCoord, HexDirection>
{
  public getDirections(): readonly HexDirection[] {
    return HexDirections.ALL;
  }

  public getSlideLines<TCell>(
    board: IBoard<TCell, HexCoord, HexDirection>,
    direction: HexDirection,
  ): readonly (readonly GenericBoardCellQuery<TCell, HexCoord>[])[] {
    const backward = HexDirections.opposite(direction);
    const lines: (readonly GenericBoardCellQuery<TCell, HexCoord>[])[] = [];
    const seenLeading = new Set<string>();

    for (const coord of board.shape.allCoords()) {
      const ahead = board.topology.getNeighbor(coord, direction);
      if (board.hasCell(ahead) || seenLeading.has(coord.key)) {
        continue;
      }
      seenLeading.add(coord.key);
      lines.push(board.getLine(coord, backward));
    }

    return Object.freeze(lines);
  }
}
