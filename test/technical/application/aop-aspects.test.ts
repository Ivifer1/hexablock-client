import { AopAspectsTestAPI } from '../../support/application/aop.test-api';
import { AopMother } from '../../support/application/aop.mother';

describe('Transversal use-case aspects: logging, timing, error reporting and autosave', () => {
  it('should_log_start_and_completion_when_move_succeeds', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenLoggedApplyMove('ApplyMove')
      .givenPreparedMove(AopMother.scoringMove(15));

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenSuccessIsLogged();
  });

  it('should_log_failure_and_rethrow_when_move_throws', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenLoggedApplyMove('ApplyMove')
      .givenPreparedMove(AopMother.failingMove())
      .givenRandomTurnFailure();

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenFailureIsLoggedAndRethrown();
  });

  it('should_log_thirty_seven_milliseconds_when_clock_advances', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenTimedApplyMove(1000, 1037, 'ApplyMove')
      .givenPreparedMove(AopMother.scoringMove(10));

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenDurationIsThirtySevenMilliseconds();
  });

  it('should_log_zero_duration_even_on_failure_when_clock_moves_backwards', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenTimedApplyMove(2000, 1950, 'ApplyMove')
      .givenPreparedMove(AopMother.failingMove())
      .givenRandomTurnFailure();

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenNegativeDriftIsZeroEvenOnFailure();
  });

  it('should_report_and_rethrow_when_no_recovery_is_configured', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenErrorHandledApplyMove({ operation: 'ApplyMove' })
      .givenPreparedMove(AopMother.failingMove())
      .givenRandomTurnFailure();

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenErrorIsReportedAndRethrown();
  });

  it('should_return_recovery_response_when_recovery_is_configured', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenErrorHandledApplyMove({ operation: 'ApplyMove', recoverWithCurrentState: true })
      .givenPreparedMove(AopMother.failingMove())
      .givenRandomTurnFailure();

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenRecoveryReturnsCurrentState();
  });

  it('should_save_snapshot_when_move_succeeds', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenAutoSavedApplyMove('mode-alpha')
      .givenPreparedMove(AopMother.scoringMove(25));

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenSuccessfulMoveIsSaved();
  });

  it('should_avoid_snapshot_when_move_is_rejected', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenAutoSavedApplyMove('mode-alpha')
      .givenPreparedMove(AopMother.rejectedMove());

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenRejectedMoveIsNotSaved();
  });

  it('should_avoid_snapshot_when_move_throws', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenAutoSavedApplyMove('mode-alpha')
      .givenPreparedMove(AopMother.failingMove())
      .givenRandomTurnFailure();

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenThrownMoveIsNotSaved();
  });

  it('should_compose_reporting_logging_timing_and_snapshot_when_move_succeeds', async () => {
    // Given (Arrange)
    const api = AopAspectsTestAPI.create();
    api
      .givenFullAopPipelineAroundApplyMove(500, 518, 'mode-alpha')
      .givenPreparedMove(AopMother.pipelineMove());

    // When (Act)
    await api
      .whenExecutingMove();

    // Then (Assert)
    api
      .thenAllAspectsRunInOrder();
  });
});
