import { GameUseCasesTestAPI } from '../_support/application/game-use-cases-test-api';

describe('Generic Game Use Cases (UC-001, UC-002, UC-003)', () => {
  const GameStatus = GameUseCasesTestAPI.statuses();
  const FailureCode = GameUseCasesTestAPI.failureCodes();

  describe('UC-001 StartGameUseCase', () => {
    it('should_create_active_initial_state_when_configuration_is_valid', async () => {
      // Given (Arrange)
      const api = GameUseCasesTestAPI.create().givenEngineReadyWithSeed();

      // When (Act)
      await api.whenStartingFreshGame();

      // Then (Assert)
      expect(api.startedStatus).toBe(GameStatus.PLAYING);
      expect(api.startedScore).toBe(0);
      expect(api.currentMoveCount).toBe(0);
    });

    it('should_reject_start_and_leave_game_unstarted_when_initial_state_is_not_playing', async () => {
      // Given (Arrange)
      const api = GameUseCasesTestAPI.create().givenEngineReadyWithSeed();

      // When (Act)
      await api.whenStartingWithAlreadyFinishedState();

      // Then (Assert)
      expect(api.errorMessage).toMatch(/initial state must have status PLAYING/i);
      expect(api.startedStatus).toBeUndefined();
    });
  });

  describe('UC-002 ApplyMoveUseCase', () => {
    it('should_apply_valid_move_and_update_score_and_move_count', async () => {
      // Given (Arrange)
      const api = GameUseCasesTestAPI.create().givenEngineReadyWithSeed();
      await api.whenStartingFreshGame();

      // When (Act)
      await api.whenApplyingMove(0, 0, 'piece-1', 20);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.currentScore).toBe(20);
      expect(api.currentMoveCount).toBe(1);
      expect(api.currentStatus).toBe(GameStatus.PLAYING);
    });

    it('should_reject_invalid_move_and_keep_previous_state_unchanged', async () => {
      // Given (Arrange)
      const api = GameUseCasesTestAPI.create().givenEngineReadyWithSeed();
      await api.whenStartingFreshGame();

      // When (Act)
      await api.whenApplyingMove(99, 99, 'outside', 10);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(false);
      expect(api.lastFailureCode).toBe(FailureCode.INVALID_MOVE);
      expect(api.currentScore).toBe(0);
      expect(api.currentMoveCount).toBe(0);
    });

    it('should_report_error_and_keep_state_unchanged_when_random_source_fails', async () => {
      // Given (Arrange)
      const api = GameUseCasesTestAPI.create().givenEngineReadyWithSeed();
      await api.whenStartingFreshGame();
      api.whenNextRandomDrawFails();

      // When (Act)
      await api.whenApplyingMove(0, 0, 'broken', 10);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/random source unavailable/i);
      expect(api.currentMoveCount).toBe(0);
      expect(api.currentScore).toBe(0);
    });
  });

  describe('UC-003 UndoRedoUseCase', () => {
    it('should_restore_previous_snapshot_and_report_updated_availability_when_undoing', async () => {
      // Given (Arrange)
      const api = GameUseCasesTestAPI.create().givenEngineReadyWithSeed();
      await api.whenStartingFreshGame();
      await api.whenApplyingMove(0, 0, 'opening', 15);
      const firstRoll = api.currentRollTag;

      // When (Act)
      await api.whenUndoingMove();

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.currentMoveCount).toBe(0);
      expect(api.currentScore).toBe(0);
      expect(api.reportedCanUndo).toBe(false);
      expect(api.reportedCanRedo).toBe(true);

      // Reapplying via redo restores the exact snapshot and roll
      await api.whenRedoingMove();
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.currentMoveCount).toBe(1);
      expect(api.currentRollTag).toBe(firstRoll);
      expect(api.reportedCanUndo).toBe(true);
      expect(api.reportedCanRedo).toBe(false);
    });

    it('should_preserve_state_and_report_unavailable_when_single_move_history_is_empty', async () => {
      // Given (Arrange)
      const api = GameUseCasesTestAPI.create().givenEngineReadyWithSeed(undefined, 'single');
      await api.whenStartingFreshGame();

      // When (Act)
      await api.whenUndoingMove();

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(false);
      expect(api.lastFailureCode).toBe(FailureCode.NOTHING_TO_UNDO);
      expect(api.reportedCanUndo).toBe(false);
      expect(api.reportedCanRedo).toBe(false);
    });
  });
});
