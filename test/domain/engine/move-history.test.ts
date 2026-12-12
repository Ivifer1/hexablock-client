import { MoveHistoryTestAPI } from '../../support/history/move-history.test-api';

describe('Move history and capacity rules (BR-003-2, BR-003-3)', () => {
  it('should_discard_the_redo_branch_when_a_new_move_is_recorded', () => {
    // Given (Arrange)
    const api = MoveHistoryTestAPI.create()
      .givenTwoMovesWithAnUndoneMoveAndANewMoveReady();

    // When (Act)
    api
      .whenRecordingPreparedMove();

    // Then (Assert)
    api
      .thenTheNewMoveCanBeUndoneAndThePreviousBranchCannotBeRestored();
  });

  it('should_restore_the_move_and_randomness_when_an_undone_move_is_redone', () => {
    // Given (Arrange)
    const api = MoveHistoryTestAPI.create()
      .givenMoveWithItsRandomnessRecorded();

    // When (Act)
    api
      .whenUndoingAndRedoing();

    // Then (Assert)
    api
      .thenTheMoveAndRandomnessAreRestored();
  });

  it('should_keep_only_the_most_recent_move_when_history_has_a_one_move_limit', () => {
    // Given (Arrange)
    const api = MoveHistoryTestAPI.create()
      .givenHistoryAtItsOneMoveLimit();

    // When (Act)
    api
      .whenUndoingTheMostRecentMove();

    // Then (Assert)
    api
      .thenOnlyTheMostRecentMoveCanBeRestored();
  });

  it('should_not_retain_moves_when_undo_is_disabled', () => {
    // Given (Arrange)
    const api = MoveHistoryTestAPI.create()
      .givenHistoryWithUndoDisabled();

    // When (Act)
    api
      .whenRecordingPreparedMove();

    // Then (Assert)
    api
      .thenUndoAndRedoAreUnavailable();
  });

  it('should_remove_undo_and_redo_options_when_history_is_cleared', () => {
    // Given (Arrange)
    const api = MoveHistoryTestAPI.create()
      .givenHistoryWithUndoAndRedoAvailable();

    // When (Act)
    api
      .whenClearingHistory();

    // Then (Assert)
    api
      .thenNoMovesCanBeRestored();
  });
});
