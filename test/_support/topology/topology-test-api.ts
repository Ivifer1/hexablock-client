import { HexCoord } from '../../../src/domain/topology/hex-coord';
import {
  HexAxis,
  HexDirection,
  HexDirections,
} from '../../../src/domain/topology/hex-direction';
import { HexTopology } from '../../../src/domain/topology/hex-topology';
import { HexCoordMother } from './hex-coord-mother';

/**
 * TopologyTestAPI (Layer 2 Testing API)
 *
 * Encapsulates HexTopology, HexDirections, and HexAxis operations and exposes
 * raw observable outcomes so Layer 1 clean tests assert business rules explicitly.
 */
export class TopologyTestAPI {
  private readonly topology = new HexTopology();
  private anchor: HexCoord = HexCoordMother.origin();
  private target: HexCoord = HexCoordMother.origin();
  private rotatedResult?: HexCoord;
  private rotatedAliasResult?: HexCoord;
  private counterClockwiseResult?: HexCoord;
  private fiveClockwiseResult?: HexCoord;
  private fullCircleResult?: HexCoord;
  private rotationStepDistances: number[] = [];
  private neighborsList: readonly HexCoord[] = [];
  private projectedLineCoords: readonly HexCoord[] = [];
  private allDirectionsList: readonly HexDirection[] = [];

  private constructor() {}

  public static create(): TopologyTestAPI {
    return new TopologyTestAPI();
  }

  public givenOriginAnchor(): this {
    this.anchor = HexCoordMother.origin();
    return this;
  }

  public givenEastUnitAnchor(): this {
    this.anchor = HexCoordMother.eastNeighbor();
    return this;
  }

  public givenInteriorAnchor(q: number, r: number): this {
    this.anchor = HexCoordMother.coord(q, r);
    return this;
  }

  public givenTargetCoordinate(q: number, r: number): this {
    this.target = HexCoordMother.coord(q, r);
    return this;
  }

  public whenQueryingAllUnitDirections(): this {
    this.allDirectionsList = HexDirections.ALL;
    return this;
  }

  public whenRotatingAnchor(steps: number): this {
    this.rotatedResult = this.topology.rotate(this.anchor, steps);
    this.rotatedAliasResult = this.topology.rotate60(this.anchor, steps);
    this.counterClockwiseResult = this.topology.rotate(this.anchor, -steps);
    this.fiveClockwiseResult = this.topology.rotate(this.anchor, 6 - steps);
    this.fullCircleResult = this.topology.rotate(this.anchor, 6);
    return this;
  }

  public whenRotatingAcrossAllSixSteps(): this {
    this.rotationStepDistances = [];
    for (let step = 1; step <= 6; step++) {
      const rotated = this.topology.rotate60(this.anchor, step);
      this.rotationStepDistances.push(
        this.topology.getDistance(HexCoordMother.origin(), rotated),
      );
    }
    return this;
  }

  public whenQueryingNeighbors(): this {
    this.neighborsList = this.topology.getNeighbors(this.anchor);
    return this;
  }

  public whenProjectingEastLine(length: number): this {
    this.projectedLineCoords = this.topology.getLine(this.anchor, HexDirection.EAST, length);
    return this;
  }

  public get unitDirectionCount(): number {
    return this.allDirectionsList.length;
  }

  public get uniqueDirectionOffsetCount(): number {
    const keys = this.allDirectionsList.map((d) => HexDirections.toOffset(d).key);
    return new Set(keys).size;
  }

  public getOppositeOf(direction: HexDirection): HexDirection {
    return HexDirections.opposite(direction);
  }

  public getAxisOf(direction: HexDirection): HexAxis {
    return HexDirections.getAxis(direction);
  }

  public get anchorKey(): string {
    return this.anchor.key;
  }

  public get rotatedCoordinate(): { q: number; r: number; key: string } {
    if (!this.rotatedResult) {
      throw new Error('No rotation performed');
    }
    return { q: this.rotatedResult.q, r: this.rotatedResult.r, key: this.rotatedResult.key };
  }

  public get rotatedAliasKey(): string {
    if (!this.rotatedAliasResult) {
      throw new Error('No rotation performed');
    }
    return this.rotatedAliasResult.key;
  }

  public get counterClockwiseKey(): string {
    return this.counterClockwiseResult?.key ?? '';
  }

  public get equivalentClockwiseKey(): string {
    return this.fiveClockwiseResult?.key ?? '';
  }

  public get fullCircleKey(): string {
    return this.fullCircleResult?.key ?? '';
  }

  public get initialDistanceFromOrigin(): number {
    return this.topology.getDistance(HexCoordMother.origin(), this.anchor);
  }

  public get distancesAtEachRotationStep(): readonly number[] {
    return this.rotationStepDistances;
  }

  public get distanceBetweenAnchorAndTarget(): number {
    return this.topology.getDistance(this.anchor, this.target);
  }

  public get symmetricDistanceBetweenTargetAndAnchor(): number {
    return this.topology.getDistance(this.target, this.anchor);
  }

  public get neighborDistances(): readonly number[] {
    return this.neighborsList.map((n) => this.topology.getDistance(this.anchor, n));
  }

  public get neighborAdjacencyFlags(): readonly boolean[] {
    return this.neighborsList.map((n) => this.topology.areNeighbors(this.anchor, n));
  }

  public get eastNeighborKey(): string {
    return this.topology.getNeighbor(this.anchor, HexDirection.EAST).key;
  }

  public get northwestNeighborKey(): string {
    return this.topology.getNeighbor(this.anchor, HexDirection.NORTHWEST).key;
  }

  public get projectedLineCells(): readonly { q: number; r: number; key: string }[] {
    return this.projectedLineCoords.map((c) => ({ q: c.q, r: c.r, key: c.key }));
  }

  public static directionsAndAxes() {
    return {
      EAST: HexDirection.EAST,
      WEST: HexDirection.WEST,
      NORTHEAST: HexDirection.NORTHEAST,
      SOUTHWEST: HexDirection.SOUTHWEST,
      NORTHWEST: HexDirection.NORTHWEST,
      SOUTHEAST: HexDirection.SOUTHEAST,
      Q_AXIS: HexAxis.Q_AXIS,
      R_AXIS: HexAxis.R_AXIS,
      S_AXIS: HexAxis.S_AXIS,
    } as const;
  }
}
