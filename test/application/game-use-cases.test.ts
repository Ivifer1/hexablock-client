import { GameUseCasesTestAPI } from '../support/application/game-use-cases.test-api';
import { GameUseCasesMother } from '../support/application/game-use-cases.mother';

describe('Generic game use cases (UC-001, UC-002, UC-003)', () => {
  it('should_start_active_at_zero_when_initial_configuration_is_valid', async () => {
    // Given (Arrange)
    const api = GameUseCasesTestAPI.create();
    api
      .givenReadyToStart(GameUseCasesMother.readyToStart());

    // When (Act)
    await api
      .whenStarting();

    // Then (Assert)
    api
      .thenFreshGameIsActive();
  });

  it('should_reject_start_without_starting_engine_when_initial_game_is_finished', async () => {
    // Given (Arrange)
    const api = GameUseCasesTestAPI.create();
    api
      .givenReadyToStart(GameUseCasesMother.finishedInitialState());

    // When (Act)
    await api
      .whenStarting();

    // Then (Assert)
    api
      .thenFinishedInitialStateIsRejected();
  });

  it('should_apply_move_and_award_twenty_when_prepared_move_is_valid', async () => {
    // Given (Arrange)
    const api = GameUseCasesTestAPI.create();
    await api
      .givenStartedGameWithMove(GameUseCasesMother.validMove());

    // When (Act)
    await api
      .whenApplyingMove();

    // Then (Assert)
    api
      .thenMoveEarnsTwentyPoints();
  });

  it('should_preserve_state_when_move_is_outside_board', async () => {
    // Given (Arrange)
    const api = GameUseCasesTestAPI.create();
    await api
      .givenStartedGameWithMove(GameUseCasesMother.outsideMove());

    // When (Act)
    await api
      .whenApplyingMove();

    // Then (Assert)
    api
      .thenInvalidMoveLeavesGameUnchanged();
  });

  it('should_report_error_without_changing_game_when_random_source_fails', async () => {
    // Given (Arrange)
    const api = GameUseCasesTestAPI.create();
    await api
      .givenStartedGameWithMove(GameUseCasesMother.failingMove(), true);

    // When (Act)
    await api
      .whenApplyingMove();

    // Then (Assert)
    api
      .thenRandomFailureLeavesGameUnchanged();
  });

  it('should_restore_initial_snapshot_and_availability_when_opening_move_is_undone', async () => {
    // Given (Arrange)
    const api = GameUseCasesTestAPI.create();
    await api
      .givenOpeningMovePlayed();

    // When (Act)
    await api
      .whenUndoing();

    // Then (Assert)
    api
      .thenUndoRestoresInitialGame();
  });

  it('should_restore_opening_snapshot_roll_and_availability_when_move_is_redone', async () => {
    // Given (Arrange)
    const api = GameUseCasesTestAPI.create();
    await api
      .givenOpeningMoveAlreadyUndone();

    // When (Act)
    await api
      .whenRedoing();

    // Then (Assert)
    api
      .thenRedoRestoresOpeningAndRoll();
  });

  it('should_reject_without_effects_when_single_move_history_is_empty', async () => {
    // Given (Arrange)
    const api = GameUseCasesTestAPI.create();
    await api
      .givenSingleMoveHistoryWithoutMoves();

    // When (Act)
    await api
      .whenUndoing();

    // Then (Assert)
    api
      .thenEmptyUndoIsRejected();
  });
});
