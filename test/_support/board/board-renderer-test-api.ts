import {
  BoardPresenter,
  HexGridLayout,
  IdentityCellVisualMapper,
  type HexOrientation,
  type IBoardGridLayout,
  type ICellVisualMapper,
} from '../../../src/adapters/board';
import { BoardOutputStore } from '../../../src/adapters/state';
import type {
  BoardBounds,
  BoardViewDTO,
  CellHighlightState,
  Point2D,
} from '../../../src/application/value-objects/board-view.dto';
import { Board, BoardBuilder, HexBoard } from '../../../src/domain/board';
import { BoardShape, HexCoord, HexGeometryFactory } from '../../../src/domain/topology';
import {
  FakeTriangleCoord,
  FakeTriangleDirection,
  FakeTriangleGeometryFactory,
} from './fake-triangle-geometry';

/**
 * FakeTriangleGridLayout (Layer 3 Test Double implementing IBoardGridLayout<FakeTriangleCoord>)
 *
 * Proves Bridge + LSP: BoardPresenter and GameBoardView project and render
 * 3-vertex triangular cells without any hexagonal assumptions.
 */
export class FakeTriangleGridLayout implements IBoardGridLayout<FakeTriangleCoord> {
  public readonly geometryId = 'triangle-fake';

  public coordToCenter(coord: FakeTriangleCoord, cellSize: number): Point2D {
    return Object.freeze({
      x: coord.col * cellSize * 1.5,
      y: coord.row * cellSize * 1.5,
    });
  }

  public getCellVertices(
    coord: FakeTriangleCoord,
    cellSize: number,
    insetRatio = 0.94,
  ): readonly Point2D[] {
    const center = this.coordToCenter(coord, cellSize);
    const r = cellSize * insetRatio;
    const pointsUp = (coord.col + coord.row) % 2 === 0;
    const sign = pointsUp ? -1 : 1;

    return Object.freeze([
      Object.freeze({ x: center.x, y: center.y + sign * r }),
      Object.freeze({ x: center.x + r * 0.866, y: center.y - sign * (r * 0.5) }),
      Object.freeze({ x: center.x - r * 0.866, y: center.y - sign * (r * 0.5) }),
    ]);
  }

  public pointToCoord(
    point: Point2D,
    cellSize: number,
    validCoords: readonly FakeTriangleCoord[],
  ): FakeTriangleCoord | undefined {
    let closest: FakeTriangleCoord | undefined;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (const coord of validCoords) {
      const center = this.coordToCenter(coord, cellSize);
      const dx = point.x - center.x;
      const dy = point.y - center.y;
      const distance = Math.hypot(dx, dy);
      if (distance < cellSize * 0.75 && distance < bestDistance) {
        bestDistance = distance;
        closest = coord;
      }
    }

    return closest;
  }

  public computeBounds(coords: readonly FakeTriangleCoord[], cellSize: number): BoardBounds {
    if (coords.length === 0) {
      return Object.freeze({ minX: 0, minY: 0, width: 0, height: 0 });
    }

    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    for (const coord of coords) {
      for (const vertex of this.getCellVertices(coord, cellSize, 1)) {
        if (vertex.x < minX) minX = vertex.x;
        if (vertex.x > maxX) maxX = vertex.x;
        if (vertex.y < minY) minY = vertex.y;
        if (vertex.y > maxY) maxY = vertex.y;
      }
    }

    return Object.freeze({
      minX,
      minY,
      width: maxX - minX,
      height: maxY - minY,
    });
  }
}

export class BoardRendererMother {
  public static hexBoardRadius(
    radius: number,
    occupiedCoords: readonly [number, number, string][] = [],
  ): HexBoard<string> {
    let board = new HexBoard<string>(BoardShape.hexagonal(radius));
    for (const [q, r, value] of occupiedCoords) {
      board = board.setCell(new HexCoord(q, r), value);
    }
    return board;
  }

  public static arbitraryFitHexBoard(): HexBoard<string> {
    const coords = [
      new HexCoord(0, 0),
      new HexCoord(1, 0),
      new HexCoord(0, 1),
      new HexCoord(-1, 1),
    ];
    return new HexBoard<string>(BoardShape.fromCoords(coords)).setCell(
      new HexCoord(0, 0),
      'piece-a',
    );
  }

  public static triangleBoard(): Board<string, FakeTriangleCoord, FakeTriangleDirection> {
    const factory = new FakeTriangleGeometryFactory();
    return BoardBuilder.fromFactory<string, FakeTriangleCoord, FakeTriangleDirection>(factory)
      .withRegularShape(1)
      .withCell(new FakeTriangleCoord(0, 0), 'tri-core')
      .build();
  }

  public static hexViewRadius2(): BoardViewDTO<string> {
    const store = new BoardOutputStore<string>();
    const presenter = new BoardPresenter({
      layout: new HexGridLayout('pointy-top'),
      visualMapper: new IdentityCellVisualMapper<string>(),
      outputPort: store,
      cellSize: 32,
    });
    return presenter.present(
      BoardRendererMother.hexBoardRadius(2, [
        [0, 0, 'cyan'],
        [1, 0, 'emerald'],
      ]),
    );
  }

  public static triangleView(): BoardViewDTO<string> {
    const store = new BoardOutputStore<string>();
    const presenter = new BoardPresenter({
      layout: new FakeTriangleGridLayout(),
      visualMapper: new IdentityCellVisualMapper<string>(),
      outputPort: store,
      cellSize: 32,
    });
    return presenter.present(BoardRendererMother.triangleBoard());
  }
}

export class HexGridLayoutTestAPI {
  private layout: HexGridLayout = new HexGridLayout('pointy-top');
  private coords: readonly HexCoord[] = BoardShape.hexagonal(2).allCoords();
  private cellSize = 40;
  private lastVertices: readonly Point2D[] = [];
  private lastCenter?: Point2D;
  private lastBounds?: BoardBounds;
  private lastResolvedCoord?: HexCoord;

  public givenOrientation(orientation: HexOrientation): this {
    this.layout = new HexGridLayout(orientation);
    return this;
  }

  public givenRegularHexShape(radius: number): this {
    this.coords = new HexGeometryFactory().createRegularShape(radius).allCoords();
    return this;
  }

  public givenArbitraryHexShape(pairs: readonly [number, number][]): this {
    this.coords = BoardShape.fromCoords(pairs.map(([q, r]) => new HexCoord(q, r))).allCoords();
    return this;
  }

  public givenCellSize(cellSize: number): this {
    this.cellSize = cellSize;
    return this;
  }

  public whenProjectingCell(q: number, r: number, insetRatio?: number): this {
    const coord = new HexCoord(q, r);
    this.lastCenter = this.layout.coordToCenter(coord, this.cellSize);
    this.lastVertices = this.layout.getCellVertices(coord, this.cellSize, insetRatio);
    return this;
  }

  public whenComputingBounds(): this {
    this.lastBounds = this.layout.computeBounds(this.coords, this.cellSize);
    return this;
  }

  public whenResolvingPoint(point: Point2D): this {
    this.lastResolvedCoord = this.layout.pointToCoord(point, this.cellSize, this.coords);
    return this;
  }

  public whenResolvingCenterOf(q: number, r: number, offset: Point2D = { x: 0, y: 0 }): this {
    const center = this.layout.coordToCenter(new HexCoord(q, r), this.cellSize);
    return this.whenResolvingPoint({ x: center.x + offset.x, y: center.y + offset.y });
  }

  public get geometryId(): string {
    return this.layout.geometryId;
  }

  public get vertices(): readonly Point2D[] {
    return this.lastVertices;
  }

  public get center(): Point2D | undefined {
    return this.lastCenter;
  }

  public get bounds(): BoardBounds | undefined {
    return this.lastBounds;
  }

  public get resolvedCoordKey(): string | undefined {
    return this.lastResolvedCoord?.key;
  }
}

export class BoardPresenterTestAPI<TCellVisual = string> {
  private readonly store = new BoardOutputStore<TCellVisual>();
  private publishedViews: BoardViewDTO<TCellVisual>[] = [];
  private lastResolvedKey?: string;

  public constructor() {
    this.store.subscribe((view) => {
      this.publishedViews.push(view);
    });
  }

  public whenPresentingHexBoard(
    board: HexBoard<string>,
    options: {
      readonly mapper?: ICellVisualMapper<string, TCellVisual>;
      readonly highlights?: ReadonlyMap<string, CellHighlightState>;
      readonly interactive?: boolean;
      readonly orientation?: HexOrientation;
    } = {},
  ): this {
    const presenter = new BoardPresenter<string, HexCoord, unknown, TCellVisual>({
      layout: new HexGridLayout(options.orientation ?? 'pointy-top'),
      visualMapper:
        options.mapper ??
        (new IdentityCellVisualMapper<string>() as unknown as ICellVisualMapper<
          string,
          TCellVisual
        >),
      outputPort: this.store,
      cellSize: 40,
    });
    presenter.present(board, {
      highlights: options.highlights,
      interactive: options.interactive,
    });
    return this;
  }

  public whenPresentingTriangleBoard(
    board: Board<string, FakeTriangleCoord, FakeTriangleDirection>,
  ): this {
    const presenter = new BoardPresenter<
      string,
      FakeTriangleCoord,
      FakeTriangleDirection,
      TCellVisual
    >({
      layout: new FakeTriangleGridLayout(),
      visualMapper: new IdentityCellVisualMapper<string>() as unknown as ICellVisualMapper<
        string,
        TCellVisual
      >,
      outputPort: this.store,
      cellSize: 40,
    });
    presenter.present(board);
    return this;
  }

  public whenResolvingPointOnTriangleBoard(
    board: Board<string, FakeTriangleCoord, FakeTriangleDirection>,
    point: Point2D,
  ): this {
    const presenter = new BoardPresenter<
      string,
      FakeTriangleCoord,
      FakeTriangleDirection,
      TCellVisual
    >({
      layout: new FakeTriangleGridLayout(),
      visualMapper: new IdentityCellVisualMapper<string>() as unknown as ICellVisualMapper<
        string,
        TCellVisual
      >,
      outputPort: this.store,
      cellSize: 40,
    });
    this.lastResolvedKey = presenter.resolveCoordAtPoint(board, point)?.key;
    return this;
  }

  public get currentView(): BoardViewDTO<TCellVisual> | undefined {
    return this.store.current;
  }

  public get publishedCount(): number {
    return this.publishedViews.length;
  }

  public get resolvedCoordKey(): string | undefined {
    return this.lastResolvedKey;
  }
}
