import { expect } from '@jest/globals';
import { BoardShapeTestAPI } from '../../_support/topology/board-shape-test-api';
import { TopologyTestAPI } from '../../_support/topology/topology-test-api';

/**
 * Business-language facade over the established fresh topology fixtures.
 * Construction remains in the existing Object Mothers and focused test APIs.
 */
export class TopologyStoryAPI {
  private readonly shape = BoardShapeTestAPI.create();
  private topology = TopologyTestAPI.create();
  private shapeScenario?: ShapeScenario;
  private invalidRadius = -1;
  private anchor = { q: 0, r: 0 };
  private target = { q: 0, r: 0 };
  private distanceExamples: readonly number[] = [];

  public static create(): TopologyStoryAPI {
    return new TopologyStoryAPI();
  }

  public givenSingleCellArena(): this {
    this.shapeScenario = 'single-cell';
    return this;
  }

  public givenSortArena(): this {
    this.shapeScenario = 'sort-arena';
    return this;
  }

  public givenLinesArena(): this {
    this.shapeScenario = 'lines-arena';
    return this;
  }

  public givenFitFigure(): this {
    this.shapeScenario = 'fit-figure';
    return this;
  }

  public givenSmallArena(): this {
    this.shapeScenario = 'small-arena';
    return this;
  }

  public givenInvalidRadius(radius: number): this {
    this.shapeScenario = 'invalid-radius';
    this.invalidRadius = radius;
    return this;
  }

  public givenFigureWithRepeatedPositions(): this {
    this.shapeScenario = 'repeated-positions';
    return this;
  }

  public givenEmptyFigure(): this {
    this.shapeScenario = 'empty-figure';
    return this;
  }

  public givenEastAnchor(): this {
    this.anchor = { q: 1, r: 0 };
    return this;
  }

  public givenOriginAnchor(): this {
    this.anchor = { q: 0, r: 0 };
    return this;
  }

  public givenInteriorAnchor(q: number, r: number): this {
    this.anchor = { q, r };
    return this;
  }

  public givenDistanceTarget(q: number, r: number): this {
    this.anchor = { q: 0, r: 0 };
    this.target = { q, r };
    return this;
  }

  public whenBuildingOrInspectingShape(): this {
    const scenario = this.requireShapeScenario();
    if (scenario === 'single-cell') this.shape.givenSingleCellHexagonalShape();
    else if (scenario === 'sort-arena') this.shape.givenRadius2SortMergeShape();
    else if (scenario === 'lines-arena') this.shape.givenRadius4LinesShape();
    else if (scenario === 'fit-figure') this.shape.givenTriHexFitFigure();
    else if (scenario === 'small-arena') {
      this.shape.givenRadius1HexagonalShape();
      this.shape.whenExtractingAllPlayableCoordinates();
      this.shape.whenMutatingExtractedCoordinatesExternally();
    } else if (scenario === 'invalid-radius') {
      this.shape.whenCreatingWithNegativeRadius(this.invalidRadius);
    } else if (scenario === 'repeated-positions') {
      this.shape.whenCreatingCustomShapeWithDuplicates();
    } else {
      this.shape.whenCreatingEmptyCustomShape();
    }
    return this;
  }

  public whenQueryingDirections(): this {
    this.topology = TopologyTestAPI.create();
    this.topology.whenQueryingAllUnitDirections();
    return this;
  }

  public whenRotatingAnchor(): this {
    this.topology = TopologyTestAPI.create().givenInteriorAnchor(this.anchor.q, this.anchor.r);
    this.topology.whenRotatingAnchor(1);
    return this;
  }

  public whenRotatingFullCircle(): this {
    this.topology = TopologyTestAPI.create().givenInteriorAnchor(this.anchor.q, this.anchor.r);
    this.topology.whenRotatingAcrossAllSixSteps();
    return this;
  }

  public whenMeasuringDistance(): this {
    const adjacent = TopologyTestAPI.create().givenOriginAnchor().givenTargetCoordinate(this.target.q, this.target.r);
    const self = TopologyTestAPI.create().givenOriginAnchor().givenTargetCoordinate(0, 0);
    const far = TopologyTestAPI.create().givenOriginAnchor().givenTargetCoordinate(3, -3);
    this.distanceExamples = [
      self.distanceBetweenAnchorAndTarget,
      adjacent.distanceBetweenAnchorAndTarget,
      adjacent.symmetricDistanceBetweenTargetAndAnchor,
      far.distanceBetweenAnchorAndTarget,
    ];
    return this;
  }

  public whenQueryingNeighbors(): this {
    this.topology = TopologyTestAPI.create().givenInteriorAnchor(this.anchor.q, this.anchor.r);
    this.topology.whenQueryingNeighbors();
    return this;
  }

  public whenProjectingLine(): this {
    this.topology = TopologyTestAPI.create().givenOriginAnchor();
    this.topology.whenProjectingEastLine(4);
    return this;
  }

  public thenArenaContainsOnlyOrigin(): void {
    expect(this.shape.cellCount).toBe(1);
    expect(this.shape.containsOrigin()).toBe(true);
    expect(this.shape.containsCoordinate(1, 0)).toBe(false);
  }

  public thenSortArenaHasCorrectBoundary(): void {
    expect(this.shape.cellCount).toBe(19);
    expect(this.shape.radius).toBe(2);
    expect(this.shape.containsOrigin()).toBe(true);
    expect(this.shape.containsAllRadius2Extremes()).toBe(true);
    expect(this.shape.containsAnyOutsideRadius2()).toBe(false);
  }

  public thenLinesArenaHasCorrectBoundary(): void {
    expect(this.shape.cellCount).toBe(61);
    expect(this.shape.radius).toBe(4);
    expect(this.shape.containsRadius4EastEdge()).toBe(true);
    expect(this.shape.containsOutsideRadius4()).toBe(false);
  }

  public thenFitFigureContainsExactlyItsCells(): void {
    expect(this.shape.cellCount).toBe(3);
    expect(this.shape.containsCoordinate(0, 0)).toBe(true);
    expect(this.shape.containsCoordinate(1, 0)).toBe(true);
    expect(this.shape.containsCoordinate(0, 1)).toBe(true);
    expect(this.shape.containsCoordinate(1, 1)).toBe(false);
  }

  public thenInvalidArenaIsRejected(): void {
    expect(this.shape.errorMessage).toMatch(/radius.*positive/i);
  }

  public thenRepeatedCoordinatesAreDeduplicated(): void {
    expect(this.shape.cellCount).toBe(2);
  }

  public thenEmptyFigureIsRejected(): void {
    expect(this.shape.errorMessage).toMatch(/empty/i);
  }

  public thenArenaCoordinatesRemainProtected(): void {
    expect(this.shape.extractedCount).toBe(8);
    expect(this.shape.cellCount).toBe(7);
    expect(this.shape.containsOutsideArenaSentinel()).toBe(false);
  }

  public thenSixUniqueDirectionsAreAvailable(): void {
    expect(this.topology.unitDirectionCount).toBe(6);
    expect(this.topology.uniqueDirectionOffsetCount).toBe(6);
  }

  public thenClockwiseRotationMovesPosition(): void {
    expect(this.topology.rotatedCoordinate).toEqual({ q: 1, r: -1, key: '1,-1' });
  }

  public thenClockwiseRotationPreservesSymmetry(): void {
    expect(this.topology.rotatedAliasKey).toBe('1,-1');
    expect(this.topology.fullCircleKey).toBe(this.topology.anchorKey);
    expect(this.topology.counterClockwiseKey).toBe(this.topology.equivalentClockwiseKey);
  }

  public thenRotationPreservesDistance(): void {
    expect(this.topology.distancesAtEachRotationStep).toHaveLength(6);
    expect(this.topology.distancesAtEachRotationStep.every(
      (distance) => distance === this.topology.initialDistanceFromOrigin,
    )).toBe(true);
  }

  public thenDistanceMatchesExpected(): void {
    expect(this.distanceExamples).toEqual([0, 1, 1, 3]);
  }

  public thenNeighborsAreAdjacent(): void {
    expect(this.topology.neighborDistances).toHaveLength(6);
    expect(this.topology.neighborDistances.every((distance) => distance === 1)).toBe(true);
    expect(this.topology.neighborAdjacencyFlags.every(Boolean)).toBe(true);
  }

  public thenLineIsContiguous(): void {
    expect(this.topology.projectedLineCells.map((cell) => cell.key)).toEqual([
      '0,0',
      '1,0',
      '2,0',
      '3,0',
    ]);
    expect(this.topology.projectedLineCells.every((cell) => cell.r === 0)).toBe(true);
  }

  public thenDirectionsHaveOppositePairs(): void {
    const directions = TopologyTestAPI.directionsAndAxes();
    expect(this.topology.getOppositeOf(directions.EAST)).toBe(directions.WEST);
    expect(this.topology.getOppositeOf(directions.WEST)).toBe(directions.EAST);
    expect(this.topology.getOppositeOf(directions.NORTHEAST)).toBe(directions.SOUTHWEST);
    expect(this.topology.getOppositeOf(directions.SOUTHWEST)).toBe(directions.NORTHEAST);
    expect(this.topology.getOppositeOf(directions.NORTHWEST)).toBe(directions.SOUTHEAST);
    expect(this.topology.getOppositeOf(directions.SOUTHEAST)).toBe(directions.NORTHWEST);
  }

  public thenDirectionsMatchTheirThreeAxes(): void {
    const directions = TopologyTestAPI.directionsAndAxes();
    expect(this.topology.getAxisOf(directions.EAST)).toBe(directions.Q_AXIS);
    expect(this.topology.getAxisOf(directions.WEST)).toBe(directions.Q_AXIS);
    expect(this.topology.getAxisOf(directions.NORTHWEST)).toBe(directions.R_AXIS);
    expect(this.topology.getAxisOf(directions.SOUTHEAST)).toBe(directions.R_AXIS);
    expect(this.topology.getAxisOf(directions.NORTHEAST)).toBe(directions.S_AXIS);
    expect(this.topology.getAxisOf(directions.SOUTHWEST)).toBe(directions.S_AXIS);
  }

  public thenRequestedNeighborsAreAvailable(): void {
    expect(this.topology.eastNeighborKey).toBe('1,0');
    expect(this.topology.northwestNeighborKey).toBe('0,-1');
  }


  private requireShapeScenario(): ShapeScenario {
    if (!this.shapeScenario) throw new Error('A board-shape example must be given before use.');
    return this.shapeScenario;
  }


}

type ShapeScenario =
  | 'single-cell'
  | 'sort-arena'
  | 'lines-arena'
  | 'fit-figure'
  | 'small-arena'
  | 'invalid-radius'
  | 'repeated-positions'
  | 'empty-figure';

