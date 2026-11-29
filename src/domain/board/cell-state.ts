/**
 * ICellState<TCell> (GoF State)
 *
 * Encapsulates the lifecycle state of a single board cell (empty vs occupied,
 * extensible to future states such as blocked/frozen without conditionals in Board).
 */
export interface ICellState<TCell> {
  isEmpty(): boolean;
  isOccupied(): boolean;
  getContent(): TCell | undefined;
  place(content: TCell): ICellState<TCell>;
  clear(): ICellState<TCell>;
}

/**
 * EmptyCellState<TCell> (Concrete State - GoF State)
 *
 * Represents a playable, unoccupied board cell.
 */
export class EmptyCellState<TCell> implements ICellState<TCell> {
  private static readonly SINGLETON = new EmptyCellState<unknown>();

  private constructor() {
    Object.freeze(this);
  }

  public static instance<TCell>(): EmptyCellState<TCell> {
    return EmptyCellState.SINGLETON as EmptyCellState<TCell>;
  }

  public isEmpty(): boolean {
    return true;
  }

  public isOccupied(): boolean {
    return false;
  }

  public getContent(): TCell | undefined {
    return undefined;
  }

  public place(content: TCell): ICellState<TCell> {
    return new OccupiedCellState<TCell>(content);
  }

  public clear(): ICellState<TCell> {
    return this;
  }
}

/**
 * OccupiedCellState<TCell> (Concrete State - GoF State)
 *
 * Represents a board cell holding a generic content payload of type TCell.
 */
export class OccupiedCellState<TCell> implements ICellState<TCell> {
  private readonly content: TCell;

  public constructor(content: TCell) {
    this.content = content;
    Object.freeze(this);
  }

  public isEmpty(): boolean {
    return false;
  }

  public isOccupied(): boolean {
    return true;
  }

  public getContent(): TCell | undefined {
    return this.content;
  }

  public place(content: TCell): ICellState<TCell> {
    return new OccupiedCellState<TCell>(content);
  }

  public clear(): ICellState<TCell> {
    return EmptyCellState.instance<TCell>();
  }
}
