import type { IBoardOutputPort } from '../../application/ports/output/IBoardOutputPort';
import type {
  BoardCellViewDTO,
  BoardViewDTO,
  CellHighlightState,
  Point2D,
} from '../../application/value-objects/board-view.dto';
import type { Board } from '../../domain/board/board';
import type { ICoord } from '../../domain/topology/icoord';
import type { IBoardGridLayout } from './IBoardGridLayout';
import type { ICellVisualMapper } from './ICellVisualMapper';

export interface BoardPresenterConfig<TCell, TCoord extends ICoord, TCellVisual> {
  readonly layout: IBoardGridLayout<TCoord>;
  readonly visualMapper: ICellVisualMapper<TCell, TCellVisual>;
  readonly outputPort: IBoardOutputPort<TCellVisual>;
  readonly cellSize?: number;
  readonly insetRatio?: number;
}

export interface BoardPresentOptions {
  readonly highlights?: ReadonlyMap<string, CellHighlightState>;
  readonly interactive?: boolean;
}

const DEFAULT_CELL_SIZE = 40;
const DEFAULT_INSET_RATIO = 0.94;

/**
 * BoardPresenter<TCell, TCoord, TDirection, TCellVisual> (GoF Bridge Abstraction - Adapters Layer)
 *
 * Projects any geometry-agnostic immutable Board into a BoardViewDTO using an
 * injected IBoardGridLayout and ICellVisualMapper, then publishes the result
 * through IBoardOutputPort.
 */
export class BoardPresenter<
  TCell,
  TCoord extends ICoord,
  TDirection,
  TCellVisual = TCell,
> {
  private readonly layout: IBoardGridLayout<TCoord>;
  private readonly visualMapper: ICellVisualMapper<TCell, TCellVisual>;
  private readonly outputPort: IBoardOutputPort<TCellVisual>;
  private readonly cellSize: number;
  private readonly insetRatio: number;

  public constructor(config: BoardPresenterConfig<TCell, TCoord, TCellVisual>) {
    this.layout = config.layout;
    this.visualMapper = config.visualMapper;
    this.outputPort = config.outputPort;
    this.cellSize = config.cellSize ?? DEFAULT_CELL_SIZE;
    this.insetRatio = config.insetRatio ?? DEFAULT_INSET_RATIO;
  }

  public present(
    board: Board<TCell, TCoord, TDirection>,
    options: BoardPresentOptions = {},
  ): BoardViewDTO<TCellVisual> {
    const coords = board.shape.allCoords();
    const bounds = this.layout.computeBounds(coords, this.cellSize);
    const defaultInteractive = options.interactive ?? true;
    const cellRadius = this.cellSize * this.insetRatio;

    const cells: BoardCellViewDTO<TCellVisual>[] = coords.map((coord) => {
      const content = board.getCell(coord);
      const occupied = content !== undefined;
      const mapped = this.visualMapper.mapCell(content, coord.key);
      const cellState = mapped.cellState ?? (occupied ? 'occupied' : 'empty');
      const highlight = options.highlights?.get(coord.key) ?? 'none';

      return Object.freeze({
        coordKey: coord.key,
        center: this.layout.coordToCenter(coord, this.cellSize),
        vertices: this.layout.getCellVertices(coord, this.cellSize, this.insetRatio),
        radius: cellRadius,
        occupied,
        cellState,
        visual: mapped.visual,
        highlight,
        interactive: mapped.interactive ?? defaultInteractive,
      });
    });

    const view: BoardViewDTO<TCellVisual> = Object.freeze({
      geometryId: this.layout.geometryId,
      cells: Object.freeze(cells),
      bounds,
      cellCount: board.cellCount,
      occupiedCount: board.occupiedCount,
    });

    this.outputPort.presentBoard(view);
    return view;
  }

  public resolveCoordAtPoint(
    board: Board<TCell, TCoord, TDirection>,
    point: Point2D,
  ): TCoord | undefined {
    return this.layout.pointToCoord(point, this.cellSize, board.shape.allCoords());
  }
}
