import { HexCoord } from '../../../src/domain/topology/hex-coord';
import { HexCoordMother } from './hex-coord-mother';

export interface CoordSnapshot {
  readonly q: number;
  readonly r: number;
  readonly s: number;
  readonly key: string;
  readonly cubicSum: number;
}

/**
 * HexCoordTestAPI (Layer 2 Testing API)
 *
 * Encapsulates HexCoord construction and exposes observable coordinate values
 * in ubiquitous domain language.
 */
export class HexCoordTestAPI {
  private primaryCoord?: HexCoord;
  private secondaryCoord?: HexCoord;
  private tertiaryCoord?: HexCoord;
  private computedCoord?: HexCoord;
  private comparisonResult?: boolean;
  private reverseComparisonResult?: boolean;

  private constructor() {}

  public static create(): HexCoordTestAPI {
    return new HexCoordTestAPI();
  }

  public givenCoordinate(q: number, r: number): this {
    this.primaryCoord = HexCoordMother.coord(q, r);
    return this;
  }

  public givenOrigin(): this {
    this.primaryCoord = HexCoordMother.origin();
    return this;
  }

  public givenMirroredPair(): this {
    const [first, second] = HexCoordMother.mirroredPair();
    this.primaryCoord = first;
    this.secondaryCoord = second;
    return this;
  }

  public givenTwoEqualAndOneDistinctCoordinate(): this {
    this.primaryCoord = HexCoordMother.symmetricCoord();
    this.secondaryCoord = HexCoordMother.symmetricCoord();
    this.tertiaryCoord = HexCoordMother.swappedCoord();
    return this;
  }

  public givenArithmeticOperands(q1: number, r1: number, q2: number, r2: number): this {
    this.primaryCoord = HexCoordMother.coord(q1, r1);
    this.secondaryCoord = HexCoordMother.coord(q2, r2);
    return this;
  }

  public whenInspectingPrimary(): this {
    this.computedCoord = this.requirePrimary();
    return this;
  }

  public whenAddingOffset(): this {
    this.computedCoord = this.requirePrimary().add(this.requireSecondary());
    return this;
  }

  public whenSubtractingOffset(): this {
    this.computedCoord = this.requirePrimary().subtract(this.requireSecondary());
    return this;
  }

  public whenScalingByFactor(factor: number): this {
    this.computedCoord = this.requirePrimary().scale(factor);
    return this;
  }

  public whenComparingEquality(): this {
    this.comparisonResult = this.requirePrimary().equals(this.requireSecondary());
    this.reverseComparisonResult = this.requireSecondary().equals(this.requirePrimary());
    return this;
  }

  public get outcome(): CoordSnapshot {
    const c = this.computedCoord ?? this.requirePrimary();
    return {
      q: c.q,
      r: c.r,
      s: c.s,
      key: c.key,
      cubicSum: c.q + c.r + c.s,
    };
  }

  public get primaryKey(): string {
    return this.requirePrimary().key;
  }

  public get secondaryKey(): string {
    return this.requireSecondary().key;
  }

  public get arePrimaryAndSecondaryEqual(): boolean {
    return this.comparisonResult ?? false;
  }

  public get isEqualitySymmetric(): boolean {
    return (this.comparisonResult ?? false) && (this.reverseComparisonResult ?? false);
  }

  public get isPrimaryDifferentFromTertiary(): boolean {
    if (!this.tertiaryCoord) {
      throw new Error('Tertiary coordinate not configured');
    }
    return this.requirePrimary().equals(this.tertiaryCoord) === false;
  }

  private requirePrimary(): HexCoord {
    if (!this.primaryCoord) {
      throw new Error('Primary coordinate not configured');
    }
    return this.primaryCoord;
  }

  private requireSecondary(): HexCoord {
    if (!this.secondaryCoord) {
      throw new Error('Secondary coordinate not configured');
    }
    return this.secondaryCoord;
  }
}
