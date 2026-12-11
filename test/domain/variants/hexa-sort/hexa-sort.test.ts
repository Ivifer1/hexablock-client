import { SortTestAPI } from '../../../support/variants/hexa-sort/sort.test-api';
import { SortProgressTestAPI } from '../../../support/variants/hexa-sort/sort-progress.test-api';

describe('Hexa Sort gameplay rules', () => {
  it('should_reject_placement_when_cell_is_occupied', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenOccupiedCell();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenMoveShouldBeRejectedWithoutEffects();
  });

  it('should_reject_placement_when_cell_is_outside_board', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenOutsideCell();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenMoveShouldBeRejectedWithoutEffects();
  });

  it('should_place_offer_and_draw_next_when_cell_is_empty', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyCell();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenOfferedStackShouldBePlacedAndReplaced();
  });

  it('should_transfer_to_larger_pile_when_top_colors_match', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenLargerMatchingNeighbor();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenLargerNeighborShouldReceiveTwoTiles();
  });

  it('should_transfer_to_new_pile_when_matching_counts_tie', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEqualMatchingNeighbor();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenNewPileShouldWinTheTie();
  });

  it('should_continue_cascades_when_transfers_expose_another_color', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenTwoExposedColors();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenBothExposedColorsShouldCascade();
  });

  it('should_preserve_lower_colors_when_ten_matching_top_tiles_clear', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenMixedPileReachingTen();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenTopGroupShouldClearAndPreserveLowerColors();
  });

  it('should_win_level_when_final_goal_is_reached', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenFinalGoalWithinReach();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenLevelShouldBeWon();
  });

  it('should_lose_when_board_is_full_before_goal', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenLastFreeCell();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenFullBoardShouldLoseBeforeItsGoal();
  });

  it('should_reject_placement_when_target_is_a_level_hole', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenCenterHole();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenMoveShouldBeRejectedWithoutEffects();
  });

  it('should_keep_ten_tiles_when_level_five_requires_twelve', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenLaterLevelReachingTen();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenTenShouldRemainBelowTheLaterLevelThreshold();
  });

  it('should_clear_twelve_tiles_when_level_five_threshold_is_reached', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenLaterLevelReachingTwelve();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenTwelveShouldClearInTheLaterLevel();
  });

  it('should_count_second_move_when_two_valid_moves_are_played', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenOfficialSessionAfterOneMove();

    // When (Act)
    api
      .whenStackIsPlaced();

    // Then (Assert)
    api
      .thenSecondMoveShouldBeCounted();
  });

  it('should_restore_only_latest_move_when_sort_undo_is_requested', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenOfficialSessionAfterTwoMoves();

    // When (Act)
    api
      .whenUndoIsRequested();

    // Then (Assert)
    api
      .thenLatestMoveShouldBeRestoredWithNoFurtherUndo();
  });

  it('should_reject_second_undo_when_latest_sort_move_is_already_undone', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenOfficialSessionAfterLatestUndo();

    // When (Act)
    api
      .whenUndoIsRequested();

    // Then (Assert)
    api
      .thenMoveShouldBeRejectedWithoutEffects();
  });

  it('should_award170_when_turn_has_four_transfers_one_clear_and_three_steps', () => {
    // Given (Arrange)
    const api = SortProgressTestAPI.create()
      .givenFourTransfersOneClearAndThreeCascadeSteps();

    // When (Act)
    api
      .whenTurnScoreIsCalculated();

    // Then (Assert)
    api
      .thenTurnShouldEarn170Points();
  });

  it('should_report_incomplete_when_only_one_of_three_goals_is_met', () => {
    // Given (Arrange)
    const api = SortProgressTestAPI.create()
      .givenOneOfThreeGoalsAnd120Points();

    // When (Act)
    api
      .whenProgressIsRead();

    // Then (Assert)
    api
      .thenProgressShouldRemainIncomplete();
  });

  it('should_report_completion_without_stars_when_level_is_won', () => {
    // Given (Arrange)
    const api = SortProgressTestAPI.create()
      .givenThreeOfThreeGoalsWon();

    // When (Act)
    api
      .whenProgressIsRead();

    // Then (Assert)
    api
      .thenProgressShouldBeCompleteWithoutStars();
  });

});
