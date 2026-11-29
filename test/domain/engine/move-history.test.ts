import { MoveHistoryTestAPI } from '../../_support/engine/move-history-test-api';

describe('UC-003 MoveHistory & Engine Value Objects (UndoLimit, RandomSnapshot, MoveFailureReason)', () => {
  describe('Engine Value Object Invariants', () => {
    it('should_reject_negative_or_non_integer_undo_limits_when_constructed', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenCreatingUndoLimit(-1).errorMessage).toMatch(/non-negative integer/i);
      expect(api.whenCreatingUndoLimit(1.5).errorMessage).toMatch(/non-negative integer/i);
      expect(api.whenCreatingUndoLimit(Number.NaN).errorMessage).toMatch(/non-negative integer/i);
    });

    it('should_reject_non_integer_random_snapshots_when_constructed', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenCreatingRandomSnapshot(Number.NaN).errorMessage).toMatch(/finite integer/i);
      expect(api.whenCreatingRandomSnapshot(Number.POSITIVE_INFINITY).errorMessage).toMatch(/finite integer/i);
      expect(api.whenCreatingRandomSnapshot(3.14).errorMessage).toMatch(/finite integer/i);
    });

    it('should_reject_blank_failure_reason_message_when_constructed', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create();

      // When (Act)
      api.whenCreatingFailureReasonWithMessage('   ');

      // Then (Assert)
      expect(api.errorMessage).toMatch(/must not be empty/i);
    });

    it('should_confirm_structural_equality_when_value_objects_hold_identical_values', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenComparingIdenticalUndoLimits(3).areValueObjectsEqual).toBe(true);
      expect(api.whenComparingIdenticalRandomSnapshots(12345).areValueObjectsEqual).toBe(true);
    });
  });

  describe('MoveHistory Stack & Capacity Policies (BR-003-2, BR-003-3)', () => {
    it('should_enable_undo_and_clear_redo_stack_when_recording_new_move_after_undo', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create()
        .givenUnlimitedHistory()
        .whenRecordingMove('first-move', 100, 200)
        .whenRecordingMove('second-move', 200, 300)
        .whenUndoing();

      // When (Act)
      api.whenRecordingMove('branch-move', 200, 400);

      // Then (Assert)
      expect(api.canUndo).toBe(true);
      expect(api.canRedo).toBe(false);
      expect(api.undoCount).toBe(2);
      expect(api.redoCount).toBe(0);
    });

    it('should_preserve_prng_snapshots_across_undo_and_redo_transitions', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create()
        .givenUnlimitedHistory()
        .whenRecordingMove('opening-move', 111, 222);

      // When (Act)
      api.whenUndoing();
      const undoneId = api.lastPoppedMoveId;
      const undoneBefore = api.lastPoppedRandomBefore;
      api.whenRedoing();

      // Then (Assert)
      expect(undoneId).toBe('opening-move');
      expect(undoneBefore).toBe(111);
      expect(api.lastPoppedMoveId).toBe('opening-move');
      expect(api.lastPoppedRandomAfter).toBe(222);
      expect(api.undoCount).toBe(1);
      expect(api.redoCount).toBe(0);
    });

    it('should_evict_oldest_move_when_single_move_undo_limit_is_exceeded', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create().givenSingleMoveHistory();

      // When (Act)
      api.whenRecordingMove('first-move').whenRecordingMove('second-move').whenUndoing();

      // Then (Assert)
      expect(api.lastPoppedMoveId).toBe('second-move');
      expect(api.canUndo).toBe(false);
      expect(api.canRedo).toBe(true);
      expect(api.undoCount).toBe(0);
      expect(api.redoCount).toBe(1);
    });

    it('should_never_retain_moves_when_undo_limit_is_disabled', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create().givenDisabledHistory();

      // When (Act)
      api.whenRecordingMove('first-move').whenRecordingMove('second-move');

      // Then (Assert)
      expect(api.canUndo).toBe(false);
      expect(api.canRedo).toBe(false);
      expect(api.undoCount).toBe(0);
    });

    it('should_empty_both_stacks_when_history_is_cleared', () => {
      // Given (Arrange)
      const api = MoveHistoryTestAPI.create()
        .givenUnlimitedHistory()
        .whenRecordingMove('m1')
        .whenRecordingMove('m2')
        .whenUndoing();

      // When (Act)
      api.whenClearingHistory();

      // Then (Assert)
      expect(api.canUndo).toBe(false);
      expect(api.canRedo).toBe(false);
      expect(api.undoCount).toBe(0);
      expect(api.redoCount).toBe(0);
    });
  });
});
