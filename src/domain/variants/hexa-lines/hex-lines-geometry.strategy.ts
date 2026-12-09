import type { GenericBoardCellQuery, IBoard } from '../../board/iboard';
import { HexCoord } from '../../topology/hex-coord';
import { HexDirection, HexDirections } from '../../topology/hex-direction';
import { HexTopology } from '../../topology/hex-topology';
import type { ILinesGeometryStrategy } from './ilines-geometry.strategy';

const HEX_LINE_FORWARD_DIRECTIONS: readonly HexDirection[] = Object.freeze([
  HexDirection.EAST,
  HexDirection.SOUTHEAST,
  HexDirection.NORTHEAST,
]);

/**
 * HexLinesGeometryStrategy (GoF Strategy)
 *
 * Hexagonal grid implementation of ILinesGeometryStrategy:
 * - Translates pieces by axial coordinate addition (q + dq, r + dr).
 * - Enumerates all lines across the 3 hexagonal axes (Q, R, S) using IBoard.getLine,
 *   without downcasting or `instanceof`.
 */
export class HexLinesGeometryStrategy
  implements ILinesGeometryStrategy<HexCoord, HexDirection>
{
  private readonly topology = new HexTopology();

  public translatePiece(
    anchor: HexCoord,
    relativeCoords: readonly HexCoord[],
  ): readonly HexCoord[] {
    return relativeCoords.map((offset) => anchor.add(offset));
  }

  public rotatePiece(relativeCoords: readonly HexCoord[]): readonly HexCoord[] {
    return relativeCoords.map((offset) => this.topology.rotate(offset, 1));
  }

  public getAllLines<TCell>(
    board: IBoard<TCell, HexCoord, HexDirection>,
  ): readonly (readonly GenericBoardCellQuery<TCell, HexCoord>[])[] {
    const lines: (readonly GenericBoardCellQuery<TCell, HexCoord>[])[] = [];

    for (const forward of HEX_LINE_FORWARD_DIRECTIONS) {
      const backward = HexDirections.opposite(forward);
      lines.push(...this.collectAxisLines(board, forward, backward));
    }

    return lines;
  }

  private collectAxisLines<TCell>(
    board: IBoard<TCell, HexCoord, HexDirection>,
    forward: HexDirection,
    backward: HexDirection,
  ): (readonly GenericBoardCellQuery<TCell, HexCoord>[])[] {
    const axisLines: (readonly GenericBoardCellQuery<TCell, HexCoord>[])[] = [];
    const seenStarts = new Set<string>();

    for (const coord of board.shape.allCoords()) {
      const prev = board.topology.getNeighbor(coord, backward);
      if (board.hasCell(prev) || seenStarts.has(coord.key)) {
        continue;
      }
      seenStarts.add(coord.key);
      axisLines.push(board.getLine(coord, forward));
    }

    return axisLines;
  }
}
