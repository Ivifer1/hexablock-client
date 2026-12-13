import { expect } from '@jest/globals';
import { GenericBoardBuilderTestAPI } from '../../_support/board/generic-board-builder-test-api';

type Scenario =
  | 'triangle'
  | 'missing-shape'
  | 'missing-topology'
  | 'hex-board'
  | 'outside-cell'
  | 'triangle-factory'
  | 'hex-factory'
  | 'missing-factory'
  | 'cell-transition';

/** Readable board-building stories over the established geometry fixtures. */
export class BoardBuilderStoryAPI {
  private readonly legacy = GenericBoardBuilderTestAPI.create();
  private scenario?: Scenario;

  public static create(): BoardBuilderStoryAPI {
    return new BoardBuilderStoryAPI();
  }

  public givenTriangleBoard(): this {
    this.scenario = 'triangle';
    return this;
  }

  public givenBoardWithoutShape(): this {
    this.scenario = 'missing-shape';
    return this;
  }

  public givenBoardWithoutTopology(): this {
    this.scenario = 'missing-topology';
    return this;
  }

  public givenHexBoard(): this {
    this.scenario = 'hex-board';
    return this;
  }

  public givenOutOfBoundsCell(): this {
    this.scenario = 'outside-cell';
    return this;
  }

  public givenRegularTriangle(): this {
    this.scenario = 'triangle-factory';
    return this;
  }

  public givenRegularHexagon(): this {
    this.scenario = 'hex-factory';
    return this;
  }

  public givenMissingGeometryFactory(): this {
    this.scenario = 'missing-factory';
    return this;
  }

  public givenCellTransition(): this {
    this.scenario = 'cell-transition';
    return this;
  }

  public whenBuildingBoard(): this {
    const scenario = this.requireScenario();

    if (scenario === 'triangle') this.legacy.whenBuildingTriangleBoardWithPreloadedCells();
    else if (scenario === 'missing-shape') this.legacy.whenBuildingBoardWithoutShape();
    else if (scenario === 'missing-topology') this.legacy.whenBuildingBoardWithoutTopology();
    else if (scenario === 'hex-board') this.legacy.whenBuildingHexBoardWithHexBuilder();
    else if (scenario === 'outside-cell') this.legacy.whenBuildingHexBoardWithOutOfBoundsCell();
    else if (scenario === 'triangle-factory') this.legacy.whenBuildingRegularTriangleBoardViaFactory(2);
    else if (scenario === 'hex-factory') this.legacy.whenBuildingRegularHexBoardViaFactory(2);
    else if (scenario === 'missing-factory') this.legacy.whenCallingWithRegularShapeWithoutGeometryFactory();
    else this.legacy.whenTransitioningBoardCellThroughEmptyAndOccupiedStates();

    return this;
  }

  public thenTriangleBoardHasItsPreloadedCells(): void {
    expect(this.legacy.triangleCellCount).toBe(4);
    expect(this.legacy.triangleOccupiedCount).toBe(2);
    expect(this.legacy.triangleEmptyCount).toBe(2);
    expect(this.legacy.triangleValueAt(0, 0)).toBe(10);
    expect(this.legacy.triangleValueAt(2, 0)).toBe(30);
    expect(this.legacy.triangleValueAt(1, 0)).toBeUndefined();
    expect(this.legacy.triangleLineLength).toBe(3);
  }

  public thenRequiredBoardDetailsAreReported(): void {
    const expected = this.scenario === 'missing-shape'
      ? /requires a board shape/i
      : /requires a topology/i;

    expect(this.legacy.errorMessage).toMatch(expected);
  }

  public thenHexBoardHasItsCells(): void {
    expect(this.legacy.hexBoardCellCount).toBe(19);
    expect(this.legacy.hexBoardOccupiedCount).toBe(2);
    expect(this.legacy.hexValueAt(0, 0)).toBe(42);
    expect(this.legacy.hexValueAt(1, 0)).toBe(8);
  }

  public thenOutOfBoundsCellIsRejected(): void {
    expect(this.legacy.errorMessage).toMatch(/outside the board shape/i);
  }

  public thenRegularTriangleHasTheRequestedShape(): void {
    expect(this.legacy.triangleCellCount).toBe(6);
    expect(this.legacy.triangleOccupiedCount).toBe(1);
    expect(this.legacy.triangleValueAt(0, 0)).toBe(99);
  }

  public thenRegularHexagonHasTheRequestedShape(): void {
    expect(this.legacy.hexBoardCellCount).toBe(19);
    expect(this.legacy.hexBoardOccupiedCount).toBe(1);
    expect(this.legacy.hexValueAt(0, 0)).toBe(7);
  }

  public thenMissingGeometryFactoryIsReported(): void {
    expect(this.legacy.errorMessage).toMatch(/requires an IGridGeometryFactory/i);
  }

  public thenCellCanBePlacedAndCleared(): void {
    expect(this.legacy.wasCellEmptyBeforePlace).toBe(true);
    expect(this.legacy.wasClearingEmptyCellNoOp).toBe(true);
    expect(this.legacy.wasCellOccupiedAfterPlace).toBe(true);
    expect(this.legacy.placedCellValue).toBe(77);
    expect(this.legacy.wasCellEmptyAfterClear).toBe(true);
    expect(this.legacy.wasBoardCellOccupiedThroughIBoard).toBe(true);
  }

  private requireScenario(): Scenario {
    if (!this.scenario) {
      throw new Error('A board scenario must be given before building.');
    }

    return this.scenario;
  }
}
