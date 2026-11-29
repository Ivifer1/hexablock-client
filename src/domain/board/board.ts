import type { IBoardShape } from '../topology/board-shape';
import type { ICoord } from '../topology/icoord';
import type { ITopology } from '../topology/itopology';

// Constraint `TCoord extends ICoord` guarantees every coordinate provides a
// deterministic `key` for Map indexing without geometry-specific parsing.
export interface GenericBoardCellEntry<TCell, TCoord extends ICoord> {
  readonly coord: TCoord;
  readonly content: TCell;
}

export interface GenericBoardCellQuery<TCell, TCoord extends ICoord> {
  readonly coord: TCoord;
  readonly content: TCell | undefined;
}

/**
 * Board<TCell, TCoord, TDirection> (Generic Aggregate Root - DDD)
 *
 * Geometry-agnostic immutable game board supporting any regular or irregular
 * grid topology (hexagonal, triangular, square) via ICoord, IBoardShape, and ITopology.
 *
 * Invariants:
 * 1. Spatial boundary containment against IBoardShape<TCoord>.
 * 2. Mathematical occupancy consistency (occupiedCount + emptyCount = cellCount).
 * 3. Strict immutability (Object.freeze) for previews and Undo/Redo snapshots.
 * 4. Complete geometry and variant agnosticism via bounded generics.
 */
export class Board<TCell, TCoord extends ICoord, TDirection> {
  public readonly shape: IBoardShape<TCoord>;
  public readonly topology: ITopology<TCoord, TDirection>;
  protected readonly _cells: ReadonlyMap<string, TCell>;
  private readonly _coordsByKey: ReadonlyMap<string, TCoord>;

  public constructor(
    shape: IBoardShape<TCoord>,
    topology: ITopology<TCoord, TDirection>,
    cells?: ReadonlyMap<string, TCell> | Iterable<[string, TCell]>,
  ) {
    this.shape = shape;
    this.topology = topology;

    const coordsByKey = new Map<string, TCoord>();
    for (const coord of shape.allCoords()) {
      coordsByKey.set(coord.key, coord);
    }
    this._coordsByKey = coordsByKey;

    const cellMap = new Map<string, TCell>(cells);
    for (const key of cellMap.keys()) {
      if (!coordsByKey.has(key)) {
        throw new Error(
          `Cannot create board: cell coordinate (${key}) is outside the board shape.`,
        );
      }
    }

    this._cells = Object.freeze(cellMap);
    Object.freeze(this);
  }

  public get cellCount(): number {
    return this.shape.cellCount;
  }

  public get occupiedCount(): number {
    return this._cells.size;
  }

  public get emptyCount(): number {
    return this.cellCount - this.occupiedCount;
  }

  public hasCell(coord: TCoord | null | undefined): boolean {
    if (!coord) return false;
    return this.shape.contains(coord);
  }

  public getCell(coord: TCoord): TCell | undefined {
    return this._cells.get(coord.key);
  }

  public isOccupied(coord: TCoord): boolean {
    return this.hasCell(coord) && this._cells.has(coord.key);
  }

  public isEmpty(coord: TCoord): boolean {
    return this.hasCell(coord) && !this._cells.has(coord.key);
  }

  public isFull(): boolean {
    return this.occupiedCount === this.cellCount;
  }

  public getOccupiedCells(): readonly GenericBoardCellEntry<TCell, TCoord>[] {
    const entries: GenericBoardCellEntry<TCell, TCoord>[] = [];
    for (const [key, content] of this._cells.entries()) {
      const coord = this._coordsByKey.get(key);
      if (coord) {
        entries.push({ coord, content });
      }
    }
    return Object.freeze(entries);
  }

  public getEmptyCoords(): readonly TCoord[] {
    const empty = this.shape.allCoords().filter((coord) => !this._cells.has(coord.key));
    return Object.freeze(empty);
  }

  public setCell(coord: TCoord, content: TCell): this {
    if (!this.hasCell(coord)) {
      throw new Error(
        `Cannot place cell: coordinate ${coord.toString()} is outside the board shape.`,
      );
    }

    const nextMap = new Map<string, TCell>(this._cells);
    nextMap.set(coord.key, content);
    return this.createNext(nextMap);
  }

  public clearCell(coord: TCoord): this {
    if (!this._cells.has(coord.key)) {
      return this;
    }

    const nextMap = new Map<string, TCell>(this._cells);
    nextMap.delete(coord.key);
    return this.createNext(nextMap);
  }

  public setCells(entries: Iterable<[TCoord, TCell]>): this {
    const nextMap = new Map<string, TCell>(this._cells);
    for (const [coord, content] of entries) {
      if (!this.hasCell(coord)) {
        throw new Error(
          `Cannot place cell: coordinate ${coord.toString()} is outside the board shape.`,
        );
      }
      nextMap.set(coord.key, content);
    }
    return this.createNext(nextMap);
  }

  public clear(): this {
    if (this._cells.size === 0) {
      return this;
    }
    return this.createNext(new Map<string, TCell>());
  }

  public getLine(
    origin: TCoord,
    direction: TDirection,
  ): readonly GenericBoardCellQuery<TCell, TCoord>[] {
    if (!this.hasCell(origin)) return [];

    const line: GenericBoardCellQuery<TCell, TCoord>[] = [];
    let current = origin;
    while (this.hasCell(current)) {
      line.push({
        coord: current,
        content: this.getCell(current),
      });
      current = this.topology.getNeighbor(current, direction);
    }
    return Object.freeze(line);
  }

  /**
   * GoF Factory Method overridden by geometry specializations (e.g. HexBoard)
   * so immutable transitions preserve the concrete subclass type.
   */
  protected createNext(cells: ReadonlyMap<string, TCell>): this {
    return new Board<TCell, TCoord, TDirection>(this.shape, this.topology, cells) as this;
  }
}
