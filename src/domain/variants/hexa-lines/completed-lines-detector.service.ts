import type { IBoard } from '../../board/iboard';
import type { ICoord } from '../../topology/icoord';
import type { ILinesGeometryStrategy } from './ilines-geometry.strategy';

export interface CompletedLinesResult<TCoord extends ICoord> {
  readonly completedLineCount: number;
  readonly coordsToClear: readonly TCoord[];
}

/**
 * CompletedLinesDetectorService<TCell, TCoord, TDirection> (Stateless Service - SRP)
 *
 * Geometry-agnostic service with a single public method (`execute`) that inspects
 * every line produced by ILinesGeometryStrategy and returns all fully occupied lines
 * and the deduplicated coordinates to clear simultaneously.
 */
export class CompletedLinesDetectorService<TCell, TCoord extends ICoord, TDirection> {
  private readonly geometry: ILinesGeometryStrategy<TCoord, TDirection>;

  public constructor(geometry: ILinesGeometryStrategy<TCoord, TDirection>) {
    this.geometry = geometry;
  }

  public execute(board: IBoard<TCell, TCoord, TDirection>): CompletedLinesResult<TCoord> {
    const allLines = this.geometry.getAllLines(board);
    const uniqueCoords = new Map<string, TCoord>();
    let completedLineCount = 0;

    for (const line of allLines) {
      if (line.length === 0 || !line.every((cell) => cell.content !== undefined)) {
        continue;
      }
      completedLineCount += 1;
      for (const cell of line) {
        uniqueCoords.set(cell.coord.key, cell.coord);
      }
    }

    return Object.freeze({
      completedLineCount,
      coordsToClear: Object.freeze(Array.from(uniqueCoords.values())),
    });
  }
}
