import type { IBoardShape } from '../topology/board-shape';
import {
  CompositeBoardShapeModifier,
  type IBoardShapeModifier,
} from '../topology/board-shape-modifier';
import type { HexCoord } from '../topology/hex-coord';
import type { HexDirection } from '../topology/hex-direction';
import { HexGeometryFactory } from '../topology/hex-geometry-factory';
import type { ICoord } from '../topology/icoord';
import type { IGridGeometryFactory } from '../topology/igrid-geometry-factory';
import type { ITopology } from '../topology/itopology';
import { Board } from './board';
import { HexBoard } from './hex-board';

/**
 * BoardBuilder<TCell, TCoord, TDirection> (GoF Builder)
 *
 * Step-by-step fluent builder for assembling immutable generic Board instances
 * of any grid geometry (hexagonal, triangular, square). Integrates with
 * IGridGeometryFactory so callers can construct regular or custom figures
 * without manually wiring shapes and topologies.
 *
 * Invariants:
 * - Both shape and topology (directly or via IGridGeometryFactory) must be present before build().
 * - Any cell outside the configured shape causes build() to fail.
 * - Each build() produces an independent immutable Board snapshot.
 */
export class BoardBuilder<TCell, TCoord extends ICoord, TDirection> {
  private geometryFactory?: IGridGeometryFactory<TCoord, TDirection>;
  private shape?: IBoardShape<TCoord>;
  private topology?: ITopology<TCoord, TDirection>;
  private readonly shapeModifiers: IBoardShapeModifier<TCoord>[] = [];
  private readonly pendingCells: [TCoord, TCell][] = [];

  private constructor(geometryFactory?: IGridGeometryFactory<TCoord, TDirection>) {
    this.geometryFactory = geometryFactory;
  }

  public static create<TCell, TCoord extends ICoord, TDirection>(): BoardBuilder<
    TCell,
    TCoord,
    TDirection
  > {
    return new BoardBuilder<TCell, TCoord, TDirection>();
  }

  public static fromFactory<TCell, TCoord extends ICoord, TDirection>(
    factory: IGridGeometryFactory<TCoord, TDirection>,
  ): BoardBuilder<TCell, TCoord, TDirection> {
    return new BoardBuilder<TCell, TCoord, TDirection>(factory);
  }

  public withGeometryFactory(factory: IGridGeometryFactory<TCoord, TDirection>): this {
    this.geometryFactory = factory;
    return this;
  }

  public withRegularShape(radius: number): this {
    const factory = this.requireGeometryFactory();
    this.shape = factory.createRegularShape(radius);
    this.topology = this.topology ?? factory.createTopology();
    return this;
  }

  public withCustomShape(coords: Iterable<TCoord>): this {
    const factory = this.requireGeometryFactory();
    this.shape = factory.createCustomShape(coords);
    this.topology = this.topology ?? factory.createTopology();
    return this;
  }

  public withShape(shape: IBoardShape<TCoord>): this {
    this.shape = shape;
    return this;
  }

  public withShapeModifier(modifier: IBoardShapeModifier<TCoord>): this {
    this.shapeModifiers.push(modifier);
    return this;
  }

  public withShapeModifiers(modifiers: Iterable<IBoardShapeModifier<TCoord>>): this {
    for (const modifier of modifiers) {
      this.shapeModifiers.push(modifier);
    }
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
    const resolvedTopology = this.topology ?? this.geometryFactory?.createTopology();

    if (!this.shape) {
      throw new Error('BoardBuilder requires a board shape before calling build().');
    }
    if (!resolvedTopology) {
      throw new Error('BoardBuilder requires a topology before calling build().');
    }

    const resolvedShape =
      this.shapeModifiers.length > 0
        ? new CompositeBoardShapeModifier<TCoord>(this.shapeModifiers).apply(this.shape)
        : this.shape;

    const emptyBoard = new Board<TCell, TCoord, TDirection>(resolvedShape, resolvedTopology);
    if (this.pendingCells.length === 0) {
      return emptyBoard;
    }
    return emptyBoard.setCells(this.pendingCells);
  }

  private requireGeometryFactory(): IGridGeometryFactory<TCoord, TDirection> {
    if (!this.geometryFactory) {
      throw new Error(
        'BoardBuilder requires an IGridGeometryFactory before calling withRegularShape() or withCustomShape().',
      );
    }
    return this.geometryFactory;
  }
}

/**
 * HexBoardBuilder<TCell> (GoF Builder specialized for HexBoard)
 *
 * Fluent builder pre-wired with HexGeometryFactory so callers can assemble
 * HexBoard<TCell> instances step by step using regular radii or custom figures.
 */
export class HexBoardBuilder<TCell> {
  private readonly geometryFactory: IGridGeometryFactory<HexCoord, HexDirection>;
  private shape?: IBoardShape<HexCoord>;
  private topology?: ITopology<HexCoord, HexDirection>;
  private readonly shapeModifiers: IBoardShapeModifier<HexCoord>[] = [];
  private readonly pendingCells: [HexCoord, TCell][] = [];

  private constructor(
    geometryFactory: IGridGeometryFactory<HexCoord, HexDirection> = new HexGeometryFactory(),
  ) {
    this.geometryFactory = geometryFactory;
  }

  public static create<TCell>(
    geometryFactory?: IGridGeometryFactory<HexCoord, HexDirection>,
  ): HexBoardBuilder<TCell> {
    return new HexBoardBuilder<TCell>(geometryFactory);
  }

  public withRegularHexagon(radius: number): this {
    this.shape = this.geometryFactory.createRegularShape(radius);
    return this;
  }

  public withCustomFigure(coords: Iterable<HexCoord>): this {
    this.shape = this.geometryFactory.createCustomShape(coords);
    return this;
  }

  public withShape(shape: IBoardShape<HexCoord>): this {
    this.shape = shape;
    return this;
  }

  public withShapeModifier(modifier: IBoardShapeModifier<HexCoord>): this {
    this.shapeModifiers.push(modifier);
    return this;
  }

  public withShapeModifiers(modifiers: Iterable<IBoardShapeModifier<HexCoord>>): this {
    for (const modifier of modifiers) {
      this.shapeModifiers.push(modifier);
    }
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

    const resolvedShape =
      this.shapeModifiers.length > 0
        ? new CompositeBoardShapeModifier<HexCoord>(this.shapeModifiers).apply(this.shape)
        : this.shape;
    const resolvedTopology = this.topology ?? this.geometryFactory.createTopology();
    const emptyBoard = new HexBoard<TCell>(resolvedShape, undefined, resolvedTopology);
    if (this.pendingCells.length === 0) {
      return emptyBoard;
    }
    return emptyBoard.setCells(this.pendingCells);
  }
}
