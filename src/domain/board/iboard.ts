import type { IBoardShape } from '../topology/board-shape';
import type { ICoord } from '../topology/icoord';
import type { ITopology } from '../topology/itopology';
import type { BoardCell } from './board-cell';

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
 * IBoard<TCell, TCoord, TDirection> (Domain Abstraction - DIP)
 *
 * Geometry-agnostic contract for an immutable game board composed of
 * state-driven BoardCell<TCell, TCoord> instances.
 */
export interface IBoard<TCell, TCoord extends ICoord, TDirection> {
  readonly shape: IBoardShape<TCoord>;
  readonly topology: ITopology<TCoord, TDirection>;
  readonly cellCount: number;
  readonly occupiedCount: number;
  readonly emptyCount: number;

  hasCell(coord: TCoord | null | undefined): boolean;
  getBoardCell(coord: TCoord): BoardCell<TCell, TCoord> | undefined;
  getCell(coord: TCoord): TCell | undefined;
  isOccupied(coord: TCoord): boolean;
  isEmpty(coord: TCoord): boolean;
  isFull(): boolean;
  getOccupiedCells(): readonly GenericBoardCellEntry<TCell, TCoord>[];
  getEmptyCoords(): readonly TCoord[];
  setCell(coord: TCoord, content: TCell): this;
  clearCell(coord: TCoord): this;
  setCells(entries: Iterable<[TCoord, TCell]>): this;
  clear(): this;
  getLine(origin: TCoord, direction: TDirection): readonly GenericBoardCellQuery<TCell, TCoord>[];
}
