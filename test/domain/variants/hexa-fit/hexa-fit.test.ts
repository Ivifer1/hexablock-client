import { FitTestAPI } from '../../../support/variants/hexa-fit/fit.test-api';

describe('Hexa Fit gameplay (UC-001..UC-004)', () => {
  it('should_preserve_the_puzzle_when_a_piece_exits_the_figure', () => {
    // Given
    const api = FitTestAPI.create()
      .givenSimplePuzzle()
      .givenOutsidePlacement();

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenPlacementShouldBeRejectedWithoutChanges();
  });

  it('should_preserve_the_puzzle_when_a_piece_overlaps_another_piece', () => {
    // Given
    const api = FitTestAPI.create()
      .givenSimplePuzzle()
      .givenFirstPieceAlreadyPlaced()
      .givenOverlappingPlacement();

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenPlacementShouldBeRejectedWithoutChanges();
  });

  it('should_rotate_the_piece_in_the_tray_when_a_sixty_degree_turn_is_requested', () => {
    // Given
    const api = FitTestAPI.create()
      .givenSimplePuzzle()
      .givenSecondPieceRotation();

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenSecondPieceShouldBeRotatedInTray();
  });

  it('should_use_the_tray_orientation_when_the_rotated_piece_is_placed', () => {
    // Given
    const api = FitTestAPI.create()
      .givenSimplePuzzle()
      .givenSecondPieceAlreadyRotated()
      .givenRotatedSecondPiecePlacement();

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenRotatedPieceShouldOccupyItsExpectedCells();
  });

  it('should_free_the_cells_and_return_the_piece_when_it_is_removed', () => {
    // Given
    const api = FitTestAPI.create()
      .givenSimplePuzzle()
      .givenFirstPieceAlreadyPlaced()
      .givenFirstPieceRemoval();

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFirstPieceShouldReturnToTray();
  });

  it.each([[0, 3, 2], [1, 5, 1]] as const)(
    'should_keep_playing_when_the_next_placement_after_%i_pieces_still_leaves_gaps',
    (placed, covered, remaining) => {
      // Given
      const api = FitTestAPI.create()
        .givenSimplePuzzle()
        .givenSolutionWithPlacedPieces(placed)
        .givenNextSolutionPlacement();

      // When
      api
        .whenPreparedMoveIsApplied();

      // Then
      api
        .thenFigureShouldRemainIncomplete(covered, remaining);
    },
  );

  it('should_win_with_three_stars_when_the_last_piece_completes_the_figure_in_eighteen_seconds', () => {
    // Given
    const api = FitTestAPI.create()
      .givenSimplePuzzle()
      .givenSolutionWithPlacedPieces(2)
      .givenElapsedSeconds(18)
      .givenNextSolutionPlacement();

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(3);
  });

  it('should_award_three_stars_when_both_three_star_limits_are_met_exactly', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFinishAfterMovesAndSeconds(4, 30);

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(3);
  });

  it('should_award_two_stars_when_moves_exceed_the_three_star_limit', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFinishAfterMovesAndSeconds(5, 30);

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(2);
  });

  it('should_award_two_stars_when_time_exceeds_the_three_star_limit', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFinishAfterMovesAndSeconds(4, 31);

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(2);
  });

  it('should_award_two_stars_when_both_two_star_limits_are_met_exactly', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFinishAfterMovesAndSeconds(7, 90);

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(2);
  });

  it('should_award_one_star_when_moves_exceed_the_two_star_limit', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFinishAfterMovesAndSeconds(8, 90);

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(1);
  });

  it('should_award_one_star_when_time_exceeds_the_two_star_limit', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFinishAfterMovesAndSeconds(7, 91);

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(1);
  });

  it('should_award_two_stars_when_three_placements_finish_in_forty_five_seconds', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFinishAfterMovesAndSeconds(3, 45);

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(2);
  });

  it('should_award_one_star_when_three_placements_finish_in_one_hundred_fifty_seconds', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFinishAfterMovesAndSeconds(3, 150);

    // When
    api
      .whenPreparedMoveIsApplied();

    // Then
    api
      .thenFigureShouldBeCompletedWithStars(1);
  });

  it('should_restore_the_initial_puzzle_when_all_four_actions_are_undone', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFourActionsPlayed();

    // When
    api
      .whenAllFourActionsAreUndone();

    // Then
    api
      .thenInitialPuzzleShouldBeRestored();
  });

  it('should_restore_the_first_two_actions_when_they_are_redone_after_undo', () => {
    // Given
    const api = FitTestAPI.create()
      .givenFourActionsPlayed()
      .givenThoseActionsAlreadyUndone()
      .givenElapsedSeconds(150);

    // When
    api
      .whenFirstTwoActionsAreRedone();

    // Then
    api
      .thenFirstTwoActionsShouldBeRestored();
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])(
    'should_win_when_the_supplied_solution_finishes_official_level_%i',
    (level) => {
      // Given
      const api = FitTestAPI.create()
        .givenOfficialLevelReadyForLastPlacement(level);

      // When
      api
        .whenPreparedMoveIsApplied();

      // Then
      api
        .thenOfficialSolutionShouldCompleteTheFigure();
    },
  );
});
