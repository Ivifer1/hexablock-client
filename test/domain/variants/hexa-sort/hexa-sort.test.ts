import { GameStatus } from '../../../../src/domain/rules/game-status';
import { SORT_EVENT_TYPES } from '../../../../src/domain/variants/hexa-sort';
import { SortTestAPI } from '../../../support/variants/hexa-sort/sort.test-api';
import { SortProgressTestAPI } from '../../../support/variants/hexa-sort/sort-progress.test-api';

describe('Hexa Sort gameplay rules', () => {
  it('should_reject_placement_when_cell_is_occupied', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyBoard()
      .givenNeighborStack(0, 0, 'rose', 2)
      .givenOfferedStack('amber', 2)
      .givenTargetCell(0, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api.thenMoveShouldBeRejectedWithoutEffects();
  });

  it('should_reject_placement_when_cell_is_outside_board', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyBoard()
      .givenOfferedStack('amber', 2)
      .givenTargetCell(5, 5);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api.thenMoveShouldBeRejectedWithoutEffects();
  });

  it('should_place_offer_and_draw_next_when_cell_is_empty', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyBoard()
      .givenOfferedStack('cyan', 2)
      .givenNextStack('violet', 2)
      .givenTargetCell(0, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api
      .thenMoveShouldSucceed()
      .thenCellShouldHaveTiles(0, 0, 'cyan', 2)
      .thenOfferedStackShouldBe('violet', 2)
      .thenLastPlacedCoordShouldBe(0, 0)
      .thenMoveCountShouldBe(1)
      .thenStatusShouldBe(GameStatus.PLAYING)
      .thenEventShouldBeEmitted(SORT_EVENT_TYPES.STACK_PLACED);
  });

  it('should_transfer_to_larger_pile_when_top_colors_match', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyBoard()
      .givenNeighborStack(0, 0, 'cyan', 4)
      .givenOfferedStack('cyan', 2)
      .givenNextStack('amber', 1)
      .givenTargetCell(1, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api
      .thenMoveShouldSucceed()
      .thenCellShouldHaveTiles(0, 0, 'cyan', 6)
      .thenCellShouldBeEmpty(1, 0)
      .thenTilesTransferredShouldBe(2)
      .thenEventShouldBeEmitted(SORT_EVENT_TYPES.CASCADE_TRANSFER);
  });

  it('should_transfer_to_new_pile_when_matching_counts_tie', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyBoard()
      .givenNeighborStack(0, 0, 'rose', 3)
      .givenOfferedStack('rose', 3)
      .givenNextStack('amber', 1)
      .givenTargetCell(1, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api
      .thenMoveShouldSucceed()
      .thenCellShouldHaveTiles(1, 0, 'rose', 6)
      .thenCellShouldBeEmpty(0, 0);
  });

  it('should_continue_cascades_when_transfers_expose_another_color', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyBoard()
      .givenNeighborStack(-1, 0, 'emerald', 3)
      .givenMixedStack(0, 0, ['emerald', 'emerald', 'rose', 'rose'])
      .givenOfferedStack('rose', 3)
      .givenTargetCell(1, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api
      .thenMoveShouldSucceed()
      .thenCellShouldHaveTiles(1, 0, 'rose', 5)
      .thenCellShouldHaveTiles(-1, 0, 'emerald', 5)
      .thenCellShouldBeEmpty(0, 0)
      .thenCascadeDepthShouldBeAtLeast(2);
  });

  it('should_preserve_lower_colors_when_ten_matching_top_tiles_clear', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyBoard()
      .givenGoalProgress(0, 3)
      .givenMixedStack(0, 0, [
        'amber',
        'amber',
        'cyan',
        'cyan',
        'cyan',
        'cyan',
        'cyan',
        'cyan',
      ])
      .givenOfferedStack('cyan', 4)
      .givenTargetCell(1, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api
      .thenOneStackShouldClearAt(0, 0, ['amber', 'amber'])
      .thenCellShouldBeEmpty(1, 0);
  });

  it('should_win_level_when_final_goal_is_reached', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenEmptyBoard()
      .givenGoalProgress(2, 3)
      .givenNeighborStack(0, 0, 'emerald', 6)
      .givenOfferedStack('emerald', 4)
      .givenTargetCell(1, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api.thenLevelShouldBeWon(3);
  });

  it('should_lose_when_board_is_full_before_goal', () => {
    // Given (Arrange)
    const api = SortTestAPI.create().givenBoardFullExceptLastCell(5);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api.thenFullBoardShouldLoseBeforeItsGoal();
  });

  it('should_reject_placement_when_target_is_a_level_hole', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenOfficialLevel(2)
      .givenOfferedStack('cyan', 2)
      .givenTargetCell(0, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api.thenMoveShouldBeRejectedWithoutEffects();
  });

  it('should_keep_ten_tiles_when_level_five_requires_twelve', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenOfficialLevel(5)
      .givenNeighborStack(1, 0, 'rose', 7)
      .givenOfferedStack('rose', 3)
      .givenTargetCell(0, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api
      .thenMoveShouldSucceed()
      .thenClearThresholdShouldBe(12)
      .thenCellShouldHaveTiles(1, 0, 'rose', 10)
      .thenCellShouldBeEmpty(0, 0)
      .thenNoStackShouldClear()
      .thenStatusShouldBe(GameStatus.PLAYING);
  });

  it('should_clear_twelve_tiles_when_level_five_threshold_is_reached', () => {
    // Given (Arrange)
    const api = SortTestAPI.create()
      .givenOfficialLevel(5)
      .givenNeighborStack(1, 0, 'rose', 7)
      .givenOfferedStack('rose', 5)
      .givenTargetCell(0, 0);

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api
      .thenClearThresholdShouldBe(12)
      .thenOneStackShouldClearAt(1, 0)
      .thenCellShouldBeEmpty(0, 0);
  });

  it('should_count_second_move_when_two_valid_moves_are_played', () => {
    // Given (Arrange)
    const api = SortTestAPI.create().givenOfficialSessionAfterOneMove();

    // When (Act)
    api.whenStackIsPlaced();

    // Then (Assert)
    api.thenMoveShouldSucceed().thenMoveCountShouldBe(2);
  });

  it('should_restore_only_latest_move_when_sort_undo_is_requested', () => {
    // Given (Arrange)
    const api = SortTestAPI.create().givenOfficialSessionAfterTwoMoves();

    // When (Act)
    api.whenUndoIsRequested();

    // Then (Assert)
    api.thenLatestMoveShouldBeRestoredWithNoFurtherUndo();
  });

  it('should_reject_second_undo_when_latest_sort_move_is_already_undone', () => {
    // Given (Arrange)
    const api = SortTestAPI.create().givenOfficialSessionAfterLatestUndo();

    // When (Act)
    api.whenUndoIsRequested();

    // Then (Assert)
    api.thenMoveShouldBeRejectedWithoutEffects();
  });

  it('should_award_170_when_turn_has_four_transfers_one_clear_and_three_steps', () => {
    // Given (Arrange)
    const api = SortProgressTestAPI.create()
      .givenFourTransfersOneClearAndThreeCascadeSteps();

    // When (Act)
    api.whenTurnScoreIsCalculated();

    // Then (Assert)
    api.thenTurnShouldEarn170Points();
  });

  it('should_report_incomplete_when_only_one_of_three_goals_is_met', () => {
    // Given (Arrange)
    const api = SortProgressTestAPI.create()
      .givenOneOfThreeGoalsAnd120Points();

    // When (Act)
    api.whenProgressIsRead();

    // Then (Assert)
    api.thenProgressShouldRemainIncomplete();
  });

  it('should_report_completion_without_stars_when_level_is_won', () => {
    // Given (Arrange)
    const api = SortProgressTestAPI.create()
      .givenThreeOfThreeGoalsWon();

    // When (Act)
    api.whenProgressIsRead();

    // Then (Assert)
    api.thenProgressShouldBeCompleteWithoutStars();
  });
});
