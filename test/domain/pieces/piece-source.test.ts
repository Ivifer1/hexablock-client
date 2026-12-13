import { PieceSourceTestAPI } from '../../support/pieces/piece-source.test-api';

describe('C-001 Piece Sources and Tray Batch Extraction', () => {
  it('should_draw_pieces_from_candidate_pool_when_using_seeded_random_source', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenASeededRandomPiecePool();

    // When (Act)
    api
      .whenDrawingThirtyPieces();

    // Then (Assert)
    api
      .thenEveryDrawComesFromTheCandidatePool();
  });

  it('should_reject_construction_when_random_candidate_pool_is_empty', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenAnEmptyRandomPiecePool();

    // When (Act)
    api
      .whenDrawingThirtyPieces();

    // Then (Assert)
    api
      .thenTheEmptyPoolIsRejected();
  });

  it('should_deliver_level_pieces_in_order_and_track_exhaustion_when_drawing_predefined_sequence', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenAnOrderedLevelSequence();

    // When (Act)
    api
      .whenDrawingTheLevelPieces();

    // Then (Assert)
    api
      .thenTheLevelPiecesAreDeliveredInOrderAndExhausted();
  });

  it('should_report_domain_error_when_drawing_from_an_exhausted_level_source', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenAnExhaustedLevelSequence();

    // When (Act)
    api
      .whenDrawingOneMorePiece();

    // Then (Assert)
    api
      .thenTheExhaustedSourceReportsItsDomainError();
  });

  it('should_extract_a_frozen_tray_batch_when_refilling_from_piece_pool', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenANumericPoolForATray();

    // When (Act)
    api
      .whenRefillingTheTrayWithThreePieces();

    // Then (Assert)
    api
      .thenTheTrayContainsThreeFrozenPiecesFromThePool();
  });

  it('should_return_available_pieces_when_a_finite_source_runs_short', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenAShortLevelSequence();

    // When (Act)
    api
      .whenRefillingTheTrayWithFivePieces();

    // Then (Assert)
    api
      .thenTheTrayContainsTheAvailablePartialBatch();
  });

  it('should_leave_level_pieces_untouched_when_a_tray_requests_zero_pieces', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenAShortLevelSequence();

    // When (Act)
    api
      .whenRefillingTheTrayWithZeroPieces();

    // Then (Assert)
    api
      .thenTheEmptyTrayDoesNotConsumeLevelPieces();
  });

  it('should_reject_tray_refill_when_batch_size_is_negative', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenAShortLevelSequence();

    // When (Act)
    api
      .whenRefillingTheTrayWithANegativeCount();

    // Then (Assert)
    api
      .thenTheBatchSizeIsRejected();
  });

  it('should_reject_tray_refill_when_batch_size_is_fractional', () => {
    // Given (Arrange)
    const api = PieceSourceTestAPI.create()
      .givenAShortLevelSequence();

    // When (Act)
    api
      .whenRefillingTheTrayWithAFractionalCount();

    // Then (Assert)
    api
      .thenTheBatchSizeIsRejected();
  });
});
