import { GameEngineTestAPI } from '../../support/engine/game-engine.test-api';

describe('Generic game session (UC-001, UC-002, UC-003)', () => {
  it('should_reset_the_game_and_both_history_directions_when_a_new_game_starts', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenStartedGame()
      .givenBothHistoryDirectionsAvailable()
      .givenFreshRestartRequested();
    // When
    game.whenGameIsRestarted();
    // Then
    game.thenGameShouldBeFresh();
  });

  it.each(['read', 'move', 'undo', 'redo'] as const)(
    'should_report_an_unstarted_game_when_the_player_requests_%s_before_starting',
    (operation) => {
      // Given
      const game = GameEngineTestAPI.create()
        .givenUnstartedGame()
        .givenRequestedOperation(operation);
      // When
      game.whenRequestedOperationIsExecuted();
      // Then
      game.thenUnstartedGameShouldBeReported();
    },
  );

  it('should_preserve_the_game_when_a_move_is_outside_the_board', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenStartedGame()
      .givenPreviousMove()
      .givenOutsidePlacement();
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenInvalidMoveShouldBeRejected().thenGameShouldBeUnchanged();
  });

  it('should_place_the_cell_and_award_points_when_the_move_is_valid', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenStartedGame()
      .givenPlacementWorth(15);
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenPlacementShouldSucceed(15);
  });

  it('should_report_the_combo_and_its_points_when_the_move_completes_a_combo', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenGameReadyForCombo()
      .givenComboPlacement();
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenComboShouldAward(60, 70);
  });

  it('should_preserve_the_game_and_history_when_random_generation_fails_during_a_turn', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenStartedGame()
      .givenPreviousMove()
      .givenNextPlacementWorth(10)
      .givenRandomFailureDuringMove();
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenRandomFailureShouldBeReported().thenGameShouldBeUnchanged();
  });

  it('should_restore_the_previous_game_and_random_state_when_the_move_is_undone', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenStartedGame()
      .givenPreviousMove();
    // When
    game.whenMoveIsUndone();
    // Then
    game.thenOpeningMoveShouldBeUndone();
  });

  it('should_repeat_the_same_random_draw_when_a_move_is_retried_after_undo', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenStartedGame()
      .givenPreviousMoveAlreadyUndone()
      .givenNextPlacementWorth(10);
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenNextPlacementShouldRepeatTheRandomDraw();
  });

  it('should_restore_the_move_and_its_result_when_the_move_is_redone', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenStartedGame()
      .givenPreviousMoveAlreadyUndone();
    // When
    game.whenMoveIsRedone();
    // Then
    game.thenOpeningMoveShouldBeRestored();
  });

  it('should_discard_the_old_redo_when_a_different_move_is_played_after_undo', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenStartedGame()
      .givenPreviousMoveAlreadyUndone()
      .givenNextPlacementWorth(20);
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenOnlyTheNewMoveShouldBeUndoable();
  });

  it('should_preserve_the_game_when_no_move_can_be_undone', () => {
    // Given
    const game = GameEngineTestAPI.create().givenStartedGame();
    // When
    game.whenMoveIsUndone();
    // Then
    game.thenUndoShouldBeUnavailable().thenGameShouldBeUnchanged();
  });

  it('should_preserve_the_game_when_no_move_can_be_redone', () => {
    // Given
    const game = GameEngineTestAPI.create().givenStartedGame();
    // When
    game.whenMoveIsRedone();
    // Then
    game.thenRedoShouldBeUnavailable().thenGameShouldBeUnchanged();
  });

  it('should_only_undo_the_latest_move_when_history_is_limited_to_one_move', () => {
    // Given
    const game =
      GameEngineTestAPI.create().givenSingleMoveHistoryWithTwoMoves();
    // When
    game.whenMoveIsUndone();
    // Then
    game.thenOnlyTheLastMoveShouldBeUndone();
  });

  it('should_win_when_the_move_reaches_the_target_score', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenGameAboutToWin()
      .givenPlacementWorth(10);
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenGameShouldBeWonWith(50);
  });

  it('should_preserve_the_result_when_a_move_is_attempted_after_victory', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenGameAlreadyWon()
      .givenNextPlacementWorth(5);
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenFinishedGameShouldBeReported().thenGameShouldBeUnchanged();
  });

  it('should_lose_when_the_last_cell_is_filled_without_reaching_the_target', () => {
    // Given
    const game = GameEngineTestAPI.create()
      .givenGameWithOneEmptyCell()
      .givenPlacementWorth(5);
    // When
    game.whenPreparedMoveIsApplied();
    // Then
    game.thenGameShouldBeLost();
  });

  it('should_resume_playing_when_the_losing_move_is_undone', () => {
    // Given
    const game = GameEngineTestAPI.create().givenGameAlreadyLost();
    // When
    game.whenMoveIsUndone();
    // Then
    game.thenLosingMoveShouldBeUndone();
  });
});
