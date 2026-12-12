type Coordinate = [number, number];

export class DomainServicesMother {
  public static validHexFootprint(): [Coordinate[], Coordinate[]] {
    return [[[0, 0], [1, 0], [0, 1]], [[-1, 0]]];
  }

  public static emptyHexFootprint(): [Coordinate[], Coordinate[]] {
    return [[], []];
  }

  public static duplicateHexCell(): [Coordinate[], Coordinate[]] {
    return [[[0, 0], [0, 0]], []];
  }

  public static outOfBoundsHexCell(): [Coordinate[], Coordinate[]] {
    return [[[0, 0], [9, 9]], []];
  }

  public static overlappingHexCell(): [Coordinate[], Coordinate[]] {
    return [[[0, 0], [1, 0]], [[1, 0]]];
  }

  public static validTriangularFootprint(): [Coordinate[], Coordinate[]] {
    return [[[0, 0], [0, 1], [1, 1]], [[2, 2]]];
  }

  public static overlappingTriangularCell(): [Coordinate[], Coordinate[]] {
    return [[[0, 0], [2, 2]], [[2, 2]]];
  }
}
