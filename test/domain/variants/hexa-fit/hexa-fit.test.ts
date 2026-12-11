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

  it.each([
    [4, 30, 3], [5, 30, 2], [4, 31, 2],
    [7, 90, 2], [8, 90, 1], [7, 91, 1],
    [3, 45, 2], [3, 150, 1],
  ])('should_award_the_configured_stars_when_the_figure_is_completed_in_%i_moves_and_%i_seconds',
    (moves, seconds, stars) => {
      // Given
      const api = FitTestAPI.create()
        .givenFinishAfterMovesAndSeconds(moves, seconds);

      // When
      api
        .whenPreparedMoveIsApplied();

      // Then
      api
        .thenFigureShouldBeCompletedWithStars(stars);
    },
  );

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
