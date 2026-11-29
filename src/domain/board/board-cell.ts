import type { ICoord } from '../topology/icoord';
import { EmptyCellState, ICellState, OccupiedCellState } from './cell-state';

/**
 * BoardCell<TCell, TCoord> (Immutable Context for GoF State inside Board Aggregate)
 *
 * Represents a single cell on a generic Board, pairing its spatial coordinate
 * (TCoord) with its current ICellState<TCell> (EmptyCellState or OccupiedCellState).
 *
 * Invariants:
 * - Immutable after construction (Object.freeze).
 * - State transitions (place / clear) delegate strictly to ICellState<TCell>
 *   and return a new BoardCell snapshot when state changes.
 */
// Constraint `TCoord extends ICoord` guarantees every cell has a deterministic key.
export class BoardCell<TCell, TCoord extends ICoord> {
  public readonly coord: TCoord;
  public readonly state: ICellState<TCell>;

  public constructor(coord: TCoord, state: ICellState<TCell>) {
    this.coord = coord;
    this.state = state;
    Object.freeze(this);
  }

  public static empty<TCell, TCoord extends ICoord>(
    coord: TCoord,
  ): BoardCell<TCell, TCoord> {
    return new BoardCell<TCell, TCoord>(coord, EmptyCellState.instance<TCell>());
  }

  public static occupied<TCell, TCoord extends ICoord>(
    coord: TCoord,
    content: TCell,
  ): BoardCell<TCell, TCoord> {
    return new BoardCell<TCell, TCoord>(coord, new OccupiedCellState<TCell>(content));
  }

  public isEmpty(): boolean {
    return this.state.isEmpty();
  }

  public isOccupied(): boolean {
    return this.state.isOccupied();
  }

  public get content(): TCell | undefined {
    return this.state.getContent();
  }

  public place(content: TCell): BoardCell<TCell, TCoord> {
    const nextState = this.state.place(content);
    return new BoardCell<TCell, TCoord>(this.coord, nextState);
  }

  public clear(): BoardCell<TCell, TCoord> {
    const nextState = this.state.clear();
    if (nextState === this.state) {
      return this;
    }
    return new BoardCell<TCell, TCoord>(this.coord, nextState);
  }
}
