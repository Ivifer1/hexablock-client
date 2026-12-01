import type { IBoardShape } from '../topology/board-shape';
import type { ICoord } from '../topology/icoord';
import type { ITopology } from '../topology/itopology';
import { BoardCell } from './board-cell';
import type {
  GenericBoardCellEntry,
  GenericBoardCellQuery,
  IBoard,
} from './iboard';

export type { GenericBoardCellEntry, GenericBoardCellQuery } from './iboard';

/**
 * Board<TCell, TCoord, TDirection> (Generic Immutable Board / GoF Factory Method)
 *
 * Geometry-agnostic immutable game board implementing IBoard and owning a
 * collection of state-driven BoardCell<TCell, TCoord> instances (GoF State:
 * EmptyCellState / OccupiedCellState).
 *
 * Invariants:
 * 1. Spatial boundary containment against IBoardShape<TCoord>.
 * 2. Every coordinate in shape has an explicit BoardCell with a valid ICellState.
 * 3. Mathematical occupancy consistency (occupiedCount + emptyCount = cellCount).
 * 4. Strict immutability (Object.freeze) for previews and Undo/Redo snapshots.
 */
export class Board<TCell, TCoord extends ICoord, TDirection>
  implements IBoard<TCell, TCoord, TDirection>
{
  public readonly shape: IBoardShape<TCoord>;
  public readonly topology: ITopology<TCoord, TDirection>;
  private readonly _boardCells: ReadonlyMap<string, BoardCell<TCell, TCoord>>;
  private readonly _occupiedCount: number;

  public constructor(
    shape: IBoardShape<TCoord>,
    topology: ITopology<TCoord, TDirection>,
    cells?: ReadonlyMap<string, TCell> | Iterable<[string, TCell]>,
  ) {
    this.shape = shape;
    this.topology = topology;

    const initialPayload = new Map<string, TCell>(cells);
    const boardCells = new Map<string, BoardCell<TCell, TCoord>>();
    let occupied = 0;

    for (const coord of shape.allCoords()) {
      if (initialPayload.has(coord.key)) {
        boardCells.set(coord.key, BoardCell.occupied(coord, initialPayload.get(coord.key)!));
        occupied += 1;
      } else {
        boardCells.set(coord.key, BoardCell.empty(coord));
      }
    }

    for (const key of initialPayload.keys()) {
      if (!boardCells.has(key)) {
        throw new Error(
          `Cannot create board: cell coordinate (${key}) is outside the board shape.`,
        );
      }
    }

    this._boardCells = Object.freeze(boardCells);
    this._occupiedCount = occupied;
    Object.freeze(this);
  }

  public get cellCount(): number {
    return this.shape.cellCount;
  }

  public get occupiedCount(): number {
    return this._occupiedCount;
  }

  public get emptyCount(): number {
    return this.cellCount - this._occupiedCount;
  }

  public hasCell(coord: TCoord | null | undefined): boolean {
    if (!coord) return false;
    return this._boardCells.has(coord.key);
  }

  public getBoardCell(coord: TCoord): BoardCell<TCell, TCoord> | undefined {
    return this._boardCells.get(coord.key);
  }

  public getCell(coord: TCoord): TCell | undefined {
    return this._boardCells.get(coord.key)?.content;
  }

  public isOccupied(coord: TCoord): boolean {
    return this._boardCells.get(coord.key)?.isOccupied() ?? false;
  }

  public isEmpty(coord: TCoord): boolean {
    return this._boardCells.get(coord.key)?.isEmpty() ?? false;
  }

  public isFull(): boolean {
    return this._occupiedCount === this.cellCount;
  }

  public getOccupiedCells(): readonly GenericBoardCellEntry<TCell, TCoord>[] {
    const entries: GenericBoardCellEntry<TCell, TCoord>[] = [];
    for (const cell of this._boardCells.values()) {
      if (cell.isOccupied()) {
        entries.push({ coord: cell.coord, content: cell.content as TCell });
      }
    }
    return Object.freeze(entries);
  }

  public getEmptyCoords(): readonly TCoord[] {
    const empty: TCoord[] = [];
    for (const cell of this._boardCells.values()) {
      if (cell.isEmpty()) {
        empty.push(cell.coord);
      }
    }
    return Object.freeze(empty);
  }

  public setCell(coord: TCoord, content: TCell): this {
    const existing = this._boardCells.get(coord.key);
    if (!existing) {
      throw new Error(
        `Cannot place cell: coordinate ${coord.toString()} is outside the board shape.`,
      );
    }

    const updatedCell = existing.place(content);
    const nextPayloads = this.extractOccupiedMap();
    if (updatedCell.isOccupied()) {
      nextPayloads.set(coord.key, updatedCell.content as TCell);
    }
    return this.createNext(nextPayloads);
  }

  public clearCell(coord: TCoord): this {
    const existing = this._boardCells.get(coord.key);
    if (!existing || existing.isEmpty()) {
      return this;
    }

    const clearedCell = existing.clear();
    const nextPayloads = this.extractOccupiedMap();
    if (clearedCell.isEmpty()) {
      nextPayloads.delete(coord.key);
    }
    return this.createNext(nextPayloads);
  }

  public setCells(entries: Iterable<[TCoord, TCell]>): this {
    const nextPayloads = this.extractOccupiedMap();
    for (const [coord, content] of entries) {
      const existing = this._boardCells.get(coord.key);
      if (!existing) {
        throw new Error(
          `Cannot place cell: coordinate ${coord.toString()} is outside the board shape.`,
        );
      }
      const updatedCell = existing.place(content);
      if (updatedCell.isOccupied()) {
        nextPayloads.set(coord.key, updatedCell.content as TCell);
      }
    }
    return this.createNext(nextPayloads);
  }

  public clear(): this {
    if (this._occupiedCount === 0) {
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

  private extractOccupiedMap(): Map<string, TCell> {
    const occupied = new Map<string, TCell>();
    for (const cell of this._boardCells.values()) {
      if (cell.isOccupied()) {
        occupied.set(cell.coord.key, cell.content as TCell);
      }
    }
    return occupied;
  }
}
