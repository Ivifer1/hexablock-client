import { expect } from '@jest/globals';
import { PieceSourceTestAPI as LegacyAPI } from '../../_support/pieces/piece-source-test-api';
import { PieceSourceMother } from '../../_support/pieces/piece-source-mother';
import { RandomMother } from '../../_support/random/random-mother';

/** Business-facing facade for piece delivery and tray refill scenarios. */
export class PieceSourceTestAPI {
  private api = LegacyAPI.create<string>();
  private numericApi = LegacyAPI.create<number>();
  private readonly candidatePieces = PieceSourceMother.standardLinePieces();
  private emptyPool = false;
  private preDrawRemainingCount?: number;
  private preDrawHasNext = false;

  private constructor() {}

  public static create(): PieceSourceTestAPI {
    return new PieceSourceTestAPI();
  }

  public givenASeededRandomPiecePool(): this {
    this.api = LegacyAPI.createStandardRandomLinePool(RandomMother.PRIMARY_SEED);
    return this;
  }

  public givenAnEmptyRandomPiecePool(): this {
    this.emptyPool = true;
    this.api = LegacyAPI.create<string>().givenEmptyRandomPieceSource();
    return this;
  }

  public givenAnOrderedLevelSequence(): this {
    this.api = LegacyAPI.create<string>().givenPredefinedPieceSource(
      PieceSourceMother.predefinedPuzzleSequence(),
    );
    this.preDrawRemainingCount = this.api.remainingCount;
    this.preDrawHasNext = this.api.hasNextPiece;
    return this;
  }

  public givenAnExhaustedLevelSequence(): this {
    this.api = LegacyAPI.create<string>()
      .givenPredefinedPieceSource(PieceSourceMother.singlePieceSequence())
      .whenDrawingSingleNextPiece();
    return this;
  }

  public givenANumericPoolForATray(): this {
    this.numericApi = LegacyAPI.create<number>().givenRandomPieceSource(
      PieceSourceMother.numericTilePool(),
      RandomMother.DISTRIBUTION_SEED,
    );
    return this;
  }

  public givenAShortLevelSequence(): this {
    this.api = LegacyAPI.create<string>().givenPredefinedPieceSource(
      PieceSourceMother.twoTilePair(),
    );
    return this;
  }

  public whenDrawingThirtyPieces(): this {
    if (!this.emptyPool) {
      this.api.whenDrawingPiecesSequentially(30);
    }
    return this;
  }

  public whenDrawingTheLevelPieces(): this {
    this.api.whenDrawingPiecesSequentially(3);
    return this;
  }

  public whenDrawingOneMorePiece(): this {
    this.api.whenDrawingSingleNextPiece();
    return this;
  }

  public whenRefillingTheTrayWithThreePieces(): this {
    this.numericApi.whenRefillingTrayWithBatchSize(3);
    return this;
  }

  public whenRefillingTheTrayWithFivePieces(): this {
    this.api.whenRefillingTrayWithBatchSize(5);
    return this;
  }

  public whenRefillingTheTrayWithZeroPieces(): this {
    this.api.whenRefillingTrayWithBatchSize(0);
    return this;
  }

  public whenRefillingTheTrayWithANegativeCount(): this {
    this.api.whenRefillingTrayWithBatchSize(-1);
    return this;
  }

  public whenRefillingTheTrayWithAFractionalCount(): this {
    this.api.whenRefillingTrayWithBatchSize(2.5);
    return this;
  }

  public thenEveryDrawComesFromTheCandidatePool(): this {
    expect(this.api.uniqueDrawnCount).toBe(this.candidatePieces.length);
    for (const piece of this.api.drawn) {
      expect(this.candidatePieces).toContain(piece);
    }
    expect(this.api.hasNextHistory.every(Boolean)).toBe(true);
    expect(this.api.hasNextPiece).toBe(true);
    return this;
  }

  public thenTheEmptyPoolIsRejected(): this {
    expect(this.api.errorMessage).toContain('non-empty array of candidate pieces');
    return this;
  }

  public thenTheLevelPiecesAreDeliveredInOrderAndExhausted(): this {
    expect(this.preDrawRemainingCount).toBe(3);
    expect(this.preDrawHasNext).toBe(true);
    expect(this.api.drawn).toEqual(['tile-1', 'tile-2', 'tile-3']);
    expect(this.api.remainingCount).toBe(0);
    expect(this.api.hasNextPiece).toBe(false);
    return this;
  }

  public thenTheExhaustedSourceReportsItsDomainError(): this {
    expect(this.api.hasNextPiece).toBe(false);
    expect(this.api.errorMessage).toContain('exhausted all available pieces');
    return this;
  }

  public thenTheTrayContainsThreeFrozenPiecesFromThePool(): this {
    expect(this.numericApi.extractedBatch).toHaveLength(3);
    expect(this.numericApi.isExtractedBatchFrozen).toBe(true);
    for (const tile of this.numericApi.extractedBatch ?? []) {
      expect(PieceSourceMother.numericTilePool()).toContain(tile);
    }
    return this;
  }

  public thenTheTrayContainsTheAvailablePartialBatch(): this {
    expect(this.api.extractedBatch).toEqual(['A', 'B']);
    expect(this.api.hasNextPiece).toBe(false);
    return this;
  }

  public thenTheEmptyTrayDoesNotConsumeLevelPieces(): this {
    expect(this.api.extractedBatch).toEqual([]);
    expect(this.api.remainingCount).toBe(2);
    return this;
  }

  public thenTheBatchSizeIsRejected(): this {
    expect(this.api.errorMessage).toContain('non-negative integer (>= 0)');
    return this;
  }
}
