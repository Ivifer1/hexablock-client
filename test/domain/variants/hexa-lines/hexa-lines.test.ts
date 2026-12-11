import { HexaLinesTestAPI } from '../../../support/variants/hexa-lines/hexa-lines.test-api';

describe('Hexa Lines gameplay (FR-003..FR-007, FR-024)', () => {
  it('should_offer_an_empty_board_and_three_pieces_when_a_game_starts', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenNewStandardSession();

    // When
    api
      .whenSessionIsStarted();

    // Then
    api
      .thenStandardGameShouldBeReady();
  });

  it('should_preserve_the_game_when_the_piece_is_outside_the_board', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenLineMissingItsCenter('horizontal')
      .givenOutsidePlacement();

    // When
    api
      .whenPreparedPieceIsPlaced();

    // Then
    api
      .thenPlacementShouldBeRejectedWithoutChanges();
  });

  it('should_preserve_the_game_when_the_piece_overlaps_an_occupied_cell', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenLineMissingItsCenter('horizontal')
      .givenOccupiedPlacement();

    // When
    api
      .whenPreparedPieceIsPlaced();

    // Then
    api
      .thenPlacementShouldBeRejectedWithoutChanges();
  });

  it('should_preserve_the_game_when_part_of_the_piece_extends_beyond_the_board', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenOverhangingBarPlacement();

    // When
    api
      .whenPreparedPieceIsPlaced();

    // Then
    api
      .thenPlacementShouldBeRejectedWithoutChanges();
  });

  it('should_preserve_the_game_when_the_tray_slot_has_already_been_used', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenUsedSlotPreparedAgain();

    // When
    api
      .whenPreparedPieceIsPlaced();

    // Then
    api
      .thenPlacementShouldBeRejectedWithoutChanges();
  });

  it.each(['horizontal', 'vertical', 'diagonal'] as const)(
    'should_clear_the_line_and_award_points_when_a_piece_completes_the_%s_axis',
    (axis) => {
      // Given
      const api = HexaLinesTestAPI.create()
        .givenLineMissingItsCenter(axis)
        .givenCenterPlacement();

      // When
      api
        .whenPreparedPieceIsPlaced();

      // Then
      api
        .thenSingleLineShouldBeCleared();
    },
  );

  it('should_clear_both_lines_and_award_the_combo_when_one_piece_completes_their_intersection', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenTwoLinesMissingTheirCenter()
      .givenCenterPlacement();

    // When
    api
      .whenPreparedPieceIsPlaced();

    // Then
    api
      .thenBothLinesShouldBeClearedWithCombo();
  });

  it.each([[0, 2], [1, 1]] as const)(
    'should_keep_unused_tray_pieces_when_a_piece_is_placed_after_%i_used_slots',
    (used, remaining) => {
      // Given
      const api = HexaLinesTestAPI.create()
        .givenTrayWithUsedPieces(used);

      // When
      api
        .whenPreparedPieceIsPlaced();

      // Then
      api
        .thenTrayShouldHaveUnusedPieces(remaining)
        .thenUndoShouldRemainDisabled();
    },
  );

  it('should_offer_three_new_pieces_when_the_last_tray_piece_is_used', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenTrayWithUsedPieces(2);

    // When
    api
      .whenPreparedPieceIsPlaced();

    // Then
    api
      .thenTrayShouldBeReplenished();
  });

  it('should_lose_despite_empty_cells_when_none_of_the_remaining_pieces_fits', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenNoRoomForTheRemainingBar()
      .givenCenterPlacement();

    // When
    api
      .whenPreparedPieceIsPlaced();

    // Then
    api
      .thenGameShouldBeLostWithEmptyCellsRemaining();
  });

  it('should_clear_a_completed_line_when_the_game_uses_triangular_geometry', () => {
    // Given
    const api = HexaLinesTestAPI.create()
      .givenTriangularLineMissingOneCell();

    // When
    api
      .whenPreparedTrianglePieceIsPlaced();

    // Then
    api
      .thenTriangleLineShouldBeCleared();
  });

  it('should_have_no_completed_goal_or_stars_when_endless_progress_is_evaluated', () => {
    // Given
    const api = HexaLinesTestAPI.create();

    // When
    api
      .whenEndlessProgressIsEvaluated();

    // Then
    api
      .thenEndlessProgressShouldHaveNoGoalsOrStars();
  });
});
