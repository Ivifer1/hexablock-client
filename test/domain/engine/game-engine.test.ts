import { GameEngineTestAPI } from '../../_support/engine/game-engine-test-api';

describe('GameEngine Aggregate Root (UC-001, UC-002, UC-003, UC-004)', () => {
  const GameStatus = GameEngineTestAPI.statuses();
  const FailureCode = GameEngineTestAPI.failureCodes();

  describe('UC-001 Start a game', () => {
    it('should_initialize_active_state_and_reset_history_when_start_is_called', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create()
        .givenStartedArena()
        .whenPlayerPlacesCell(0, 0, 'opening', 10);

      // When (Act)
      api.whenStartingFreshArena();

      // Then (Assert)
      expect(api.currentStatus).toBe(GameStatus.PLAYING);
      expect(api.currentScore).toBe(0);
      expect(api.currentMoveCount).toBe(0);
      expect(api.currentOccupiedCount).toBe(0);
      expect(api.canUndo).toBe(false);
      expect(api.canRedo).toBe(false);
    });

    it('should_throw_domain_error_when_operating_before_start', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenUnstartedEngine();

      // When (Act) & Then (Assert)
      expect(api.whenQueryingState().errorMessage).toMatch(/not been started/i);
      expect(api.whenPlayerPlacesCell(0, 0, 'm1', 10).errorMessage).toMatch(/not been started/i);
      expect(api.whenPlayerUndoesMove().errorMessage).toMatch(/not been started/i);
      expect(api.whenPlayerRedoesMove().errorMessage).toMatch(/not been started/i);
      expect(api.canUndo).toBe(false);
      expect(api.canRedo).toBe(false);
    });
  });

  describe('UC-002 Apply a move & 5-phase turn lifecycle', () => {
    it('should_reject_invalid_move_and_preserve_state_and_prng_when_rules_declare_invalid', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedSeededArena();
      const snapshotBefore = api.currentPrngSnapshot;

      // When (Act)
      api.whenPlayerPlacesCell(99, 99, 'outside', 10);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(false);
      expect(api.lastFailureCode).toBe(FailureCode.INVALID_MOVE);
      expect(api.lastOutcomeEvents).toEqual([]);
      expect(api.currentMoveCount).toBe(0);
      expect(api.currentScore).toBe(0);
      expect(api.canUndo).toBe(false);
      expect(api.currentPrngSnapshot).toBe(snapshotBefore);
    });

    it('should_execute_turn_lifecycle_and_accumulate_scored_points_when_move_is_valid', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedArena();

      // When (Act)
      api.whenPlayerPlacesCell(0, 0, 'tile-a', 15);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.currentMoveCount).toBe(1);
      expect(api.currentScore).toBe(15);
      expect(api.currentStatus).toBe(GameStatus.PLAYING);
      expect(api.cellValueAt(0, 0)).toBe(15);
      expect(api.lastOutcomeScoreResult?.pointsEarned).toBe(15);
      expect(api.lastOutcomeScoreResult?.newTotalScore).toBe(15);
      expect(api.canUndo).toBe(true);
    });

    it('should_emit_domain_events_and_apply_combo_score_multiplier_when_combo_triggers', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedArenaReadyForCombo();

      // When (Act)
      api.whenPlayerPlacesCell(0, 1, 'combo-cell', 10);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.lastOutcomeEvents).toHaveLength(1);
      expect(api.lastOutcomeEvents[0].type).toBe('COMBO_TRIGGERED');
      expect(api.lastOutcomeScoreResult?.multiplier).toBe(2);
      expect(api.lastOutcomeScoreResult?.pointsEarned).toBe(60);
      expect(api.currentScore).toBe(70);
    });

    it('should_preserve_previous_state_history_and_prng_when_turn_execution_throws', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedSeededArena();
      const prngBeforeFailure = api.currentPrngSnapshot;

      // When (Act)
      api.whenNextMoveFailsRandomGeneration().whenPlayerPlacesCell(0, 0, 'boom', 10);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/random source unavailable/i);
      expect(api.currentMoveCount).toBe(0);
      expect(api.currentOccupiedCount).toBe(0);
      expect(api.canUndo).toBe(false);
      expect(api.currentPrngSnapshot).toBe(prngBeforeFailure);
    });
  });

  describe('UC-003 Undo / Redo with anti-cheat PRNG restoration', () => {
    it('should_restore_previous_state_and_prng_snapshot_when_undo_is_called', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedSeededArena();
      const prngAtStart = api.currentPrngSnapshot;
      api.whenPlayerPlacesCell(0, 0, 'first-try', 10);
      const firstRoll = api.currentRollTag;

      // When (Act)
      api.whenPlayerUndoesMove();
      const prngAfterUndo = api.currentPrngSnapshot;
      api.whenPlayerPlacesCell(1, 0, 'retry-after-undo', 10);

      // Then (Assert)
      expect(prngAfterUndo).toBe(prngAtStart);
      expect(api.currentRollTag).toBe(firstRoll);
      expect(api.cellValueAt(0, 0)).toBeUndefined();
      expect(api.cellValueAt(1, 0)).toBe(10);
    });

    it('should_reapply_undone_move_and_advance_prng_snapshot_when_redo_is_called', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedSeededArena();
      api.whenPlayerPlacesCell(0, 0, 'move-1', 12);
      const prngAfterMove1 = api.currentPrngSnapshot;
      const rollAfterMove1 = api.currentRollTag;
      api.whenPlayerUndoesMove();

      // When (Act)
      api.whenPlayerRedoesMove();

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.currentMoveCount).toBe(1);
      expect(api.currentScore).toBe(12);
      expect(api.cellValueAt(0, 0)).toBe(12);
      expect(api.currentRollTag).toBe(rollAfterMove1);
      expect(api.currentPrngSnapshot).toBe(prngAfterMove1);
      expect(api.canUndo).toBe(true);
      expect(api.canRedo).toBe(false);
    });

    it('should_clear_redo_stack_when_new_move_is_applied_after_undo', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create()
        .givenStartedArena()
        .whenPlayerPlacesCell(0, 0, 'm1', 10)
        .whenPlayerUndoesMove();

      // When (Act)
      api.whenPlayerPlacesCell(1, 0, 'm2', 20);

      // Then (Assert)
      expect(api.canRedo).toBe(false);
      expect(api.redoCount).toBe(0);
      expect(api.undoCount).toBe(1);
    });

    it('should_return_failure_outcome_and_preserve_state_when_undo_or_redo_is_unavailable', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedArena();

      // When (Act) & Then (Assert)
      api.whenPlayerUndoesMove();
      expect(api.lastOutcomeSucceeded).toBe(false);
      expect(api.lastFailureCode).toBe(FailureCode.NOTHING_TO_UNDO);
      expect(api.currentMoveCount).toBe(0);

      api.whenPlayerRedoesMove();
      expect(api.lastOutcomeSucceeded).toBe(false);
      expect(api.lastFailureCode).toBe(FailureCode.NOTHING_TO_REDO);
      expect(api.currentMoveCount).toBe(0);
    });

    it('should_enforce_single_move_undo_limit_when_configured_for_single_step_history', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create()
        .givenStartedSeededArena(undefined, 'single')
        .whenPlayerPlacesCell(0, 0, 'm1', 10)
        .whenPlayerPlacesCell(1, 0, 'm2', 15);

      // When (Act)
      api.whenPlayerUndoesMove();

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.currentMoveCount).toBe(1);
      expect(api.canUndo).toBe(false);
      expect(api.canRedo).toBe(true);
    });
  });

  describe('UC-004 Terminal status transitions (Victory & Defeat)', () => {
    it('should_transition_status_to_won_and_reject_subsequent_moves_when_target_score_is_reached', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedArenaAboutToWin(40, 50);

      // When (Act)
      api.whenPlayerPlacesCell(0, 0, 'winning-move', 10);
      const statusAfterWin = api.currentStatus;
      api.whenPlayerPlacesCell(1, 0, 'extra-move', 5);

      // Then (Assert)
      expect(statusAfterWin).toBe(GameStatus.WON);
      expect(api.lastOutcomeSucceeded).toBe(false);
      expect(api.lastFailureCode).toBe(FailureCode.GAME_ALREADY_FINISHED);
      expect(api.currentScore).toBe(50);
    });

    it('should_transition_status_to_lost_when_board_has_no_remaining_valid_moves', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create().givenStartedArenaWithOneCellRemaining();

      // When (Act)
      api.whenPlayerPlacesCell(0, 0, 'final-cell', 5);

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.currentStatus).toBe(GameStatus.LOST);
    });

    it('should_allow_undoing_a_losing_move_and_restore_playing_status_when_undo_is_available', () => {
      // Given (Arrange)
      const api = GameEngineTestAPI.create()
        .givenStartedArenaWithOneCellRemaining()
        .whenPlayerPlacesCell(0, 0, 'final-cell', 5);

      // When (Act)
      api.whenPlayerUndoesMove();

      // Then (Assert)
      expect(api.lastOutcomeSucceeded).toBe(true);
      expect(api.currentStatus).toBe(GameStatus.PLAYING);
      expect(api.cellValueAt(0, 0)).toBeUndefined();
    });
  });
});
