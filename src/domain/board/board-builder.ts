import type { IBoardShape } from '../topology/board-shape';
import type { HexCoord } from '../topology/hex-coord';
import type { HexDirection } from '../topology/hex-direction';
import { HexTopology } from '../topology/hex-topology';
import type { ICoord } from '../topology/icoord';
import type { ITopology } from '../topology/itopology';
import { Board } from './board';
import { HexBoard } from './hex-board';

/**
 * BoardBuilder<TCell, TCoord, TDirection> (GoF Builder)
 *
 * Step-by-step fluent builder for assembling immutable generic Board instances
 * of any grid geometry (hexagonal, triangular, square).
 *
 * Invariants:
 * - Both shape and topology must be provided before build().
 * - Any cell outside the configured shape causes build() to fail.
 * - Each build() produces an independent immutable Board snapshot.
 */
export class BoardBuilder<TCell, TCoord extends ICoord, TDirection> {
  private shape?: IBoardShape<TCoord>;
  private topology?: ITopology<TCoord, TDirection>;
  private readonly pendingCells: [TCoord, TCell][] = [];

  private constructor() {}

  public static create<TCell, TCoord extends ICoord, TDirection>(): BoardBuilder<
    TCell,
    TCoord,
    TDirection
  > {
    return new BoardBuilder<TCell, TCoord, TDirection>();
  }

  public withShape(shape: IBoardShape<TCoord>): this {
    this.shape = shape;
    return this;
  }

  public withTopology(topology: ITopology<TCoord, TDirection>): this {
    this.topology = topology;
    return this;
  }

  public withCell(coord: TCoord, content: TCell): this {
    this.pendingCells.push([coord, content]);
    return this;
  }

  public withCells(entries: Iterable<[TCoord, TCell]>): this {
    for (const entry of entries) {
      this.pendingCells.push(entry);
    }
    return this;
  }

  public build(): Board<TCell, TCoord, TDirection> {
    if (!this.shape) {
      throw new Error('BoardBuilder requires a board shape before calling build().');
    }
    if (!this.topology) {
      throw new Error('BoardBuilder requires a topology before calling build().');
    }

    const emptyBoard = new Board<TCell, TCoord, TDirection>(this.shape, this.topology);
    if (this.pendingCells.length === 0) {
      return emptyBoard;
    }
    return emptyBoard.setCells(this.pendingCells);
  }
}

/**
 * HexBoardBuilder<TCell> (GoF Builder specialized for HexBoard)
 *
 * Fluent builder defaulting to HexTopology so callers can assemble HexBoard<TCell>
 * instances step by step with shape and pre-populated cells.
 */
export class HexBoardBuilder<TCell> {
  private shape?: IBoardShape<HexCoord>;
  private topology: ITopology<HexCoord, HexDirection> = new HexTopology();
  private readonly pendingCells: [HexCoord, TCell][] = [];

  private constructor() {}

  public static create<TCell>(): HexBoardBuilder<TCell> {
    return new HexBoardBuilder<TCell>();
  }

  public withShape(shape: IBoardShape<HexCoord>): this {
    this.shape = shape;
    return this;
  }

  public withTopology(topology: ITopology<HexCoord, HexDirection>): this {
    this.topology = topology;
    return this;
  }

  public withCell(coord: HexCoord, content: TCell): this {
    this.pendingCells.push([coord, content]);
    return this;
  }

  public withCells(entries: Iterable<[HexCoord, TCell]>): this {
    for (const entry of entries) {
      this.pendingCells.push(entry);
    }
    return this;
  }

  public build(): HexBoard<TCell> {
    if (!this.shape) {
      throw new Error('HexBoardBuilder requires a board shape before calling build().');
    }

    const emptyBoard = new HexBoard<TCell>(this.shape, undefined, this.topology);
    if (this.pendingCells.length === 0) {
      return emptyBoard;
    }
    return emptyBoard.setCells(this.pendingCells);
  }
}
