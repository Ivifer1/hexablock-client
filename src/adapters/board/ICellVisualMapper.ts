import type { CellState } from '../../application/value-objects/board-view.dto';

export interface MappedCellVisual<TCellVisual> {
  readonly cellState?: CellState;
  readonly visual: TCellVisual | undefined;
  readonly interactive?: boolean;
}

/**
 * ICellVisualMapper<TCell, TCellVisual> (GoF Strategy - Adapters Layer)
 *
 * Translates a variant's domain cell content (and optional domain State-pattern
 * metadata) into presentation-friendly visual data without coupling
 * BoardPresenter to any concrete game variant.
 */
export interface ICellVisualMapper<TCell, TCellVisual> {
  mapCell(content: TCell | undefined, coordKey: string): MappedCellVisual<TCellVisual>;
}

/**
 * IdentityCellVisualMapper passes domain cell content directly as the visual
 * payload and derives standard 'occupied' / 'empty' cell states.
 */
export class IdentityCellVisualMapper<TCell> implements ICellVisualMapper<TCell, TCell> {
  public mapCell(content: TCell | undefined): MappedCellVisual<TCell> {
    return {
      cellState: content !== undefined ? 'occupied' : 'empty',
      visual: content,
    };
  }
}
