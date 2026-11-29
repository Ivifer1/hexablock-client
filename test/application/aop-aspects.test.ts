import { AopAspectsTestAPI } from '../_support/application/aop-aspects-test-api';

describe('AOP Use Case Decorators (Logging, Timing, ErrorHandling, AutoSave)', () => {
  describe('Aspect Value Object Invariants (OperationName & DurationMs)', () => {
    it('should_reject_blank_operation_name_and_negative_or_non_finite_duration_when_constructed', () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenCreatingInvalidOperationName('   ').errorMessage).toMatch(/must not be empty/i);
      expect(api.whenCreatingInvalidDurationMs(-10).errorMessage).toMatch(/non-negative/i);
      expect(api.whenCreatingInvalidDurationMs(Number.NaN).errorMessage).toMatch(/non-negative/i);
    });
  });

  describe('LoggingUseCaseDecorator', () => {
    it('should_log_start_and_completion_through_logger_port_when_use_case_succeeds', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create().givenLoggedApplyMove('ApplyMove');

      // When (Act)
      await api.whenExecutingMove(0, 0, 'tile-1', 15);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.logs).toEqual([
        { level: 'info', operation: 'ApplyMove', message: 'started' },
        { level: 'info', operation: 'ApplyMove', message: 'completed' },
      ]);
    });

    it('should_log_error_and_rethrow_when_wrapped_use_case_throws', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create()
        .givenLoggedApplyMove('ApplyMove')
        .whenArmingTurnFailure();

      // When (Act)
      await api.whenExecutingMove(0, 0, 'boom', 10);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/random source unavailable/i);
      expect(api.logs).toHaveLength(2);
      expect(api.logs[0]).toEqual({ level: 'info', operation: 'ApplyMove', message: 'started' });
      expect(api.logs[1].level).toBe('error');
      expect(api.logs[1].message).toMatch(/random source unavailable/i);
    });
  });

  describe('TimingUseCaseDecorator', () => {
    it('should_measure_elapsed_duration_with_injected_clock_when_use_case_completes', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create().givenTimedApplyMove(1000, 1037, 'ApplyMove');

      // When (Act)
      await api.whenExecutingMove(0, 0, 'tile-1', 10);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.logs).toEqual([
        { level: 'info', operation: 'ApplyMove', message: 'duration=37ms' },
      ]);
    });

    it('should_clamp_negative_clock_drift_to_zero_and_still_log_duration_on_failure', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create()
        .givenTimedApplyMove(2000, 1950, 'ApplyMove')
        .whenArmingTurnFailure();

      // When (Act)
      await api.whenExecutingMove(0, 0, 'boom', 10);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/random source unavailable/i);
      expect(api.logs).toEqual([
        { level: 'info', operation: 'ApplyMove', message: 'duration=0ms' },
      ]);
    });
  });

  describe('ErrorHandlingUseCaseDecorator', () => {
    it('should_report_error_to_boundary_and_rethrow_when_no_fallback_is_configured', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create()
        .givenErrorHandledApplyMove({ operation: 'ApplyMove' })
        .whenArmingTurnFailure();

      // When (Act)
      await api.whenExecutingMove(0, 0, 'boom', 10);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/random source unavailable/i);
      expect(api.reportedErrors).toHaveLength(1);
      expect(api.reportedErrors[0].operation).toBe('ApplyMove');
      expect(api.reportedErrors[0].message).toMatch(/random source unavailable/i);
    });

    it('should_report_error_and_return_fallback_response_when_recovery_handler_is_provided', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create()
        .givenErrorHandledApplyMove({ operation: 'ApplyMove', recoverWithCurrentState: true })
        .whenArmingTurnFailure();

      // When (Act)
      await api.whenExecutingMove(0, 0, 'boom', 10);

      // Then (Assert)
      expect(api.errorMessage).toBeUndefined();
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.reportedErrors).toHaveLength(1);
    });
  });

  describe('AutoSaveUseCaseDecorator', () => {
    it('should_persist_session_snapshot_when_move_succeeds', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create().givenAutoSavedApplyMove('mode-alpha');

      // When (Act)
      await api.whenExecutingMove(0, 0, 'tile-1', 25);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.savedSnapshotCount).toBe(1);
      expect(api.savedSnapshotScore).toBe(25);
    });

    it('should_not_persist_snapshot_when_move_is_rejected_or_throws', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create().givenAutoSavedApplyMove('mode-alpha');

      // When (Act) — rejected move outside board
      await api.whenExecutingMove(99, 99, 'outside', 10);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(false);
      expect(api.savedSnapshotCount).toBe(0);

      // When (Act) — mid-turn exception
      api.whenArmingTurnFailure();
      await api.whenExecutingMove(0, 0, 'boom', 10);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/random source unavailable/i);
      expect(api.savedSnapshotCount).toBe(0);
    });
  });

  describe('Stacked AOP Decorator Pipeline', () => {
    it('should_compose_error_handling_logging_timing_and_auto_save_in_order', async () => {
      // Given (Arrange)
      const api = AopAspectsTestAPI.create().givenFullAopPipelineAroundApplyMove(
        500,
        518,
        'mode-alpha',
      );

      // When (Act)
      await api.whenExecutingMove(0, 0, 'combo-piece', 30);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.savedSnapshotCount).toBe(1);
      expect(api.savedSnapshotScore).toBe(30);
      expect(api.reportedErrors).toEqual([]);
      expect(api.logs).toEqual([
        { level: 'info', operation: 'ApplyMove', message: 'started' },
        { level: 'info', operation: 'ApplyMove', message: 'duration=18ms' },
        { level: 'info', operation: 'ApplyMove', message: 'completed' },
      ]);
    });
  });
});
