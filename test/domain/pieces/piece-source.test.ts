import { PieceSourceMother } from '../../_support/pieces/piece-source-mother';
import { PieceSourceTestAPI } from '../../_support/pieces/piece-source-test-api';
import { RandomMother } from '../../_support/random/random-mother';

describe('C-001 Piece Sources & Tray Batch Extraction', () => {
  describe('RandomPieceSource (FR-003, NFR-001)', () => {
    it('should_supply_pieces_randomly_from_candidate_pool_using_seeded_random', () => {
      // Given (Arrange)
      const candidates = PieceSourceMother.standardLinePieces();
      const api = PieceSourceTestAPI.createStandardRandomLinePool(RandomMother.PRIMARY_SEED);

      // When (Act)
      api.whenDrawingPiecesSequentially(30);

      // Then (Assert)
      expect(api.hasNextPiece).toBe(true);
      expect(api.hasNextHistory.every((flag) => flag)).toBe(true);
      expect(api.uniqueDrawnCount).toBe(candidates.length);
      api.drawn.forEach((piece) => expect(candidates).toContain(piece));
    });

    it('should_reject_empty_candidate_pool_when_initializing_random_piece_source', () => {
      // Given (Arrange)
      const api = PieceSourceTestAPI.create();

      // When (Act)
      api.givenEmptyRandomPieceSource();

      // Then (Assert)
      expect(api.errorMessage).toContain('non-empty array of candidate pieces');
    });
  });

  describe('PredefinedPieceSource (FR-008 Level Pieces)', () => {
    it('should_supply_level_pieces_in_exact_order_and_track_exhaustion', () => {
      // Given (Arrange)
      const api = PieceSourceTestAPI.create<string>().givenPredefinedPieceSource(
        PieceSourceMother.predefinedPuzzleSequence(),
      );

      // When (Act) & Then (Assert)
      expect(api.remainingCount).toBe(3);
      expect(api.hasNextPiece).toBe(true);

      api.whenDrawingPiecesSequentially(3);

      expect(api.drawn).toEqual(['tile-1', 'tile-2', 'tile-3']);
      expect(api.remainingCount).toBe(0);
      expect(api.hasNextPiece).toBe(false);
    });

    it('should_throw_domain_error_when_drawing_past_predefined_source_exhaustion', () => {
      // Given (Arrange)
      const api = PieceSourceTestAPI.create<string>()
        .givenPredefinedPieceSource(PieceSourceMother.singlePieceSequence())
        .whenDrawingSingleNextPiece();

      // When (Act)
      api.whenDrawingSingleNextPiece();

      // Then (Assert)
      expect(api.hasNextPiece).toBe(false);
      expect(api.errorMessage).toContain('exhausted all available pieces');
    });
  });

  describe('takeBatch Pure Helper (SRP/ISP Decoupling, FR-003, FR-006)', () => {
    it('should_extract_frozen_tray_batch_matching_requested_count', () => {
      // Given (Arrange)
      const pool = PieceSourceMother.numericTilePool();
      const api = PieceSourceTestAPI.create<number>().givenRandomPieceSource(
        pool,
        RandomMother.DISTRIBUTION_SEED,
      );

      // When (Act)
      api.whenRefillingTrayWithBatchSize(3);

      // Then (Assert)
      expect(api.extractedBatch).toHaveLength(3);
      expect(api.isExtractedBatchFrozen).toBe(true);
      api.extractedBatch?.forEach((tile) => expect(pool).toContain(tile));
    });

    it('should_extract_partial_batch_when_finite_source_exhausts_before_count', () => {
      // Given (Arrange)
      const api = PieceSourceTestAPI.create<string>().givenPredefinedPieceSource(
        PieceSourceMother.twoTilePair(),
      );

      // When (Act)
      api.whenRefillingTrayWithBatchSize(5);

      // Then (Assert)
      expect(api.extractedBatch).toEqual(['A', 'B']);
      expect(api.hasNextPiece).toBe(false);
    });

    it('should_return_empty_batch_without_consuming_pieces_when_count_is_zero', () => {
      // Given (Arrange)
      const api = PieceSourceTestAPI.create<string>().givenPredefinedPieceSource(
        PieceSourceMother.twoTilePair(),
      );

      // When (Act)
      api.whenRefillingTrayWithBatchSize(0);

      // Then (Assert)
      expect(api.extractedBatch).toEqual([]);
      expect(api.remainingCount).toBe(2);
    });

    it('should_reject_negative_or_fractional_batch_sizes', () => {
      // Given (Arrange)
      const api = PieceSourceTestAPI.create<number>().givenPredefinedPieceSource(
        PieceSourceMother.numericTilePool(),
      );

      // When (Act) & Then (Assert)
      expect(api.whenRefillingTrayWithBatchSize(-1).errorMessage).toContain(
        'non-negative integer (>= 0)',
      );
      expect(api.whenRefillingTrayWithBatchSize(2.5).errorMessage).toContain(
        'non-negative integer (>= 0)',
      );
    });
  });
});
