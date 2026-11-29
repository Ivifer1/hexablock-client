import { HexCoord } from '../../../src/domain/topology/hex-coord';

/**
 * HexCoordMother (Object Mother)
 *
 * Supplies fresh, named domain coordinate presets so clean tests never
 * construct HexCoord directly.
 */
export class HexCoordMother {
  public static origin(): HexCoord {
    return HexCoord.ORIGIN;
  }

  public static coord(q: number, r: number): HexCoord {
    return new HexCoord(q, r);
  }

  public static eastNeighbor(): HexCoord {
    return new HexCoord(1, 0);
  }

  public static northwestNeighbor(): HexCoord {
    return new HexCoord(0, -1);
  }

  public static southeastInside(): HexCoord {
    return new HexCoord(0, 1);
  }

  public static diagonalInside(): HexCoord {
    return new HexCoord(1, -1);
  }

  public static sampleVectorA(): HexCoord {
    return new HexCoord(2, -3);
  }

  public static symmetricCoord(): HexCoord {
    return new HexCoord(3, -1);
  }

  public static swappedCoord(): HexCoord {
    return new HexCoord(1, 3);
  }

  public static mirroredPair(): readonly [HexCoord, HexCoord] {
    return [new HexCoord(1, -2), new HexCoord(-1, 2)];
  }

  public static radius2Extremes(): readonly HexCoord[] {
    return [new HexCoord(2, 0), new HexCoord(0, -2), new HexCoord(-2, 2)];
  }

  public static outsideRadius2(): readonly HexCoord[] {
    return [new HexCoord(3, 0), new HexCoord(2, 1)];
  }

  public static radius4EastEdge(): HexCoord {
    return new HexCoord(4, 0);
  }

  public static outsideRadius4(): HexCoord {
    return new HexCoord(5, 0);
  }

  public static outsideArena(): HexCoord {
    return new HexCoord(99, 99);
  }

  public static triHexCluster(): readonly HexCoord[] {
    return [new HexCoord(0, 0), new HexCoord(1, 0), new HexCoord(0, 1)];
  }

  public static clusterWithDuplicate(): readonly HexCoord[] {
    return [new HexCoord(1, 1), new HexCoord(1, 1), new HexCoord(0, 0)];
  }
}
