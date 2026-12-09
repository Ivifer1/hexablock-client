import { BoardShape } from '../../../src/domain/topology/board-shape';
import { HexCoord } from '../../../src/domain/topology/hex-coord';
import { HexCoordMother } from './hex-coord-mother';

/**
 * BoardShapeMother (Object Mother)
 *
 * Provides fresh domain board shape presets matching HexaBlock variants.
 */
export class BoardShapeMother {
  public static singleCellPoint(): BoardShape {
    return BoardShape.hexagonal(0);
  }

  public static smallRingRadius1(): BoardShape {
    return BoardShape.hexagonal(1);
  }

  public static sortAndMergeArena(): BoardShape {
    return BoardShape.hexagonal(2);
  }

  public static linesArena(): BoardShape {
    return BoardShape.hexagonal(4);
  }

  public static triHexFitFigure(): BoardShape {
    return BoardShape.fromCoords(HexCoordMother.triHexCluster());
  }
}

/**
 * BoardShapeTestAPI (Layer 2 Testing API)
 *
 * Encapsulates BoardShape creation, queries, and error capture without
 * exposing direct HexCoord or BoardShape imports to Layer 1 tests.
 */
export class BoardShapeTestAPI {
  private shape?: BoardShape;
  private extractedCoords?: HexCoord[];
  private capturedError?: Error;

  private constructor() {}

  public static create(): BoardShapeTestAPI {
    return new BoardShapeTestAPI();
  }

  public givenSingleCellHexagonalShape(): this {
    this.shape = BoardShapeMother.singleCellPoint();
    return this;
  }

  public givenRadius1HexagonalShape(): this {
    this.shape = BoardShapeMother.smallRingRadius1();
    return this;
  }

  public givenRadius2SortMergeShape(): this {
    this.shape = BoardShapeMother.sortAndMergeArena();
    return this;
  }

  public givenRadius4LinesShape(): this {
    this.shape = BoardShapeMother.linesArena();
    return this;
  }

  public givenTriHexFitFigure(): this {
    this.shape = BoardShapeMother.triHexFitFigure();
    return this;
  }

  public whenCreatingWithNegativeRadius(radius: number): this {
    this.capturedError = undefined;
    try {
      this.shape = BoardShape.hexagonal(radius);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenCreatingCustomShapeWithDuplicates(): this {
    this.shape = BoardShape.fromCoords(HexCoordMother.clusterWithDuplicate());
    return this;
  }

  public whenCreatingEmptyCustomShape(): this {
    this.capturedError = undefined;
    try {
      this.shape = BoardShape.fromCoords([]);
    } catch (err) {
      this.capturedError = err as Error;
    }
    return this;
  }

  public whenExtractingAllPlayableCoordinates(): this {
    this.extractedCoords = this.requireShape().allCoords();
    return this;
  }

  public whenMutatingExtractedCoordinatesExternally(): this {
    const coords = this.extractedCoords ?? this.requireShape().allCoords();
    coords.push(HexCoordMother.outsideArena());
    this.extractedCoords = coords;
    return this;
  }

  public get cellCount(): number {
    return this.requireShape().cellCount;
  }

  public get radius(): number | undefined {
    return this.requireShape().radius;
  }

  public get extractedCount(): number {
    return (this.extractedCoords ?? []).length;
  }

  public get errorMessage(): string | undefined {
    return this.capturedError?.message;
  }

  public containsOrigin(): boolean {
    return this.requireShape().contains(HexCoordMother.origin());
  }

  public containsCoordinate(q: number, r: number): boolean {
    return this.requireShape().contains(HexCoordMother.coord(q, r));
  }

  public containsAllRadius2Extremes(): boolean {
    const shape = this.requireShape();
    return HexCoordMother.radius2Extremes().every((c) => shape.contains(c));
  }

  public containsAnyOutsideRadius2(): boolean {
    const shape = this.requireShape();
    return HexCoordMother.outsideRadius2().some((c) => shape.contains(c));
  }

  public containsRadius4EastEdge(): boolean {
    return this.requireShape().contains(HexCoordMother.radius4EastEdge());
  }

  public containsOutsideRadius4(): boolean {
    return this.requireShape().contains(HexCoordMother.outsideRadius4());
  }

  public containsOutsideArenaSentinel(): boolean {
    return this.requireShape().contains(HexCoordMother.outsideArena());
  }

  private requireShape(): BoardShape {
    if (!this.shape) {
      throw new Error('BoardShape not created yet');
    }
    return this.shape;
  }
}
