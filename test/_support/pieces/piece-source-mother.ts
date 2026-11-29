/**
 * PieceSourceMother (Object Mother)
 *
 * Supplies fresh domain piece pools for testing RandomPieceSource and
 * PredefinedPieceSource.
 */
export class PieceSourceMother {
  public static standardLinePieces(): readonly string[] {
    return ['piece-A', 'piece-B', 'piece-C'];
  }

  public static predefinedPuzzleSequence(): readonly string[] {
    return ['tile-1', 'tile-2', 'tile-3'];
  }

  public static singlePieceSequence(): readonly string[] {
    return ['only-one'];
  }

  public static twoTilePair(): readonly string[] {
    return ['A', 'B'];
  }

  public static numericTilePool(): readonly number[] {
    return [1, 2, 3, 4, 5];
  }
}
