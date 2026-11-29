import type { IBoardShape } from '../topology/board-shape';
import type { HexCoord } from '../topology/hex-coord';
import { HexAxis, HexDirection } from '../topology/hex-direction';
import { HexTopology } from '../topology/hex-topology';
import type { ITopology } from '../topology/itopology';
import {
  Board,
  GenericBoardCellEntry,
  GenericBoardCellQuery,
} from './board';

export type BoardCellEntry<TCell> = GenericBoardCellEntry<TCell, HexCoord>;
export type BoardCellQuery<TCell> = GenericBoardCellQuery<TCell, HexCoord>;

/**
 * HexBoard<TCell> (Hexagonal Specialization of Board Aggregate Root - DDD)
 *
 * Specializes the generic Board<TCell, TCoord, TDirection> for hexagonal axial
 * geometry (HexCoord, HexDirection, HexTopology) and adds 3-axis line extraction
 * (Q, R, S) without duplicating any generic board state or invariant logic.
 */
export class HexBoard<TCell> extends Board<TCell, HexCoord, HexDirection> {
  public constructor(
    shape: IBoardShape<HexCoord>,
    cells?: ReadonlyMap<string, TCell> | Iterable<[string, TCell]>,
    topology: ITopology<HexCoord, HexDirection> = new HexTopology(),
  ) {
    super(shape, topology, cells);
  }

  /**
   * Extracts all parallel lines across the board on the specified HexAxis (Q, R, or S).
   * Used by game rules strategies (e.g. line clearance and combo detection).
   */
  public getLinesOnAxis(axis: HexAxis): readonly (readonly BoardCellQuery<TCell>[])[] {
    const grouped = this.groupCoordsByAxis(axis);
    const sortedKeys = Array.from(grouped.keys()).sort((a, b) => a - b);
    const result: (readonly BoardCellQuery<TCell>[])[] = [];

    for (const key of sortedKeys) {
      const coordsInLine = grouped.get(key) ?? [];
      coordsInLine.sort((a, b) => (axis === HexAxis.R_AXIS ? a.r - b.r : a.q - b.q));

      const lineQueries: BoardCellQuery<TCell>[] = coordsInLine.map((coord) => ({
        coord,
        content: this.getCell(coord),
      }));
      result.push(Object.freeze(lineQueries));
    }

    return Object.freeze(result);
  }

  protected override createNext(cells: ReadonlyMap<string, TCell>): this {
    return new HexBoard<TCell>(this.shape, cells, this.topology) as this;
  }

  private groupCoordsByAxis(axis: HexAxis): Map<number, HexCoord[]> {
    const grouped = new Map<number, HexCoord[]>();
    for (const coord of this.shape.allCoords()) {
      const groupKey = this.axisGroupKey(coord, axis);
      const bucket = grouped.get(groupKey);
      if (bucket) {
        bucket.push(coord);
      } else {
        grouped.set(groupKey, [coord]);
      }
    }
    return grouped;
  }

  private axisGroupKey(coord: HexCoord, axis: HexAxis): number {
    if (axis === HexAxis.Q_AXIS) return coord.r;
    if (axis === HexAxis.R_AXIS) return coord.q;
    return coord.s;
  }
}
