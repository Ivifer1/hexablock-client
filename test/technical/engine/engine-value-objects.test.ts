import { MoveHistoryTestAPI } from '../../support/history/move-history.test-api';

describe('Engine value object invariants', () => {
  it('should_reject_negative_or_fractional_undo_limits_when_they_are_created', () => {
    // Given (Arrange)
    const negative = MoveHistoryTestAPI.create()
      .givenUndoLimitCandidate(-1);
    const fractional = MoveHistoryTestAPI.create()
      .givenUndoLimitCandidate(1.5);
    const notANumber = MoveHistoryTestAPI.create()
      .givenUndoLimitCandidate(Number.NaN);

    // When (Act)
    negative.whenCreatingUndoLimit();
    fractional.whenCreatingUndoLimit();
    notANumber.whenCreatingUndoLimit();

    // Then (Assert)
    negative.thenInputIsRejectedWith(/non-negative integer/i);
    fractional.thenInputIsRejectedWith(/non-negative integer/i);
    notANumber.thenInputIsRejectedWith(/non-negative integer/i);
  });

  it('should_reject_non_integer_random_snapshots_when_they_are_created', () => {
    // Given (Arrange)
    const notANumber = MoveHistoryTestAPI.create()
      .givenRandomSnapshotCandidate(Number.NaN);
    const infinite = MoveHistoryTestAPI.create()
      .givenRandomSnapshotCandidate(Number.POSITIVE_INFINITY);
    const fractional = MoveHistoryTestAPI.create()
      .givenRandomSnapshotCandidate(3.14);

    // When (Act)
    notANumber.whenCreatingRandomSnapshot();
    infinite.whenCreatingRandomSnapshot();
    fractional.whenCreatingRandomSnapshot();

    // Then (Assert)
    notANumber.thenInputIsRejectedWith(/finite integer/i);
    infinite.thenInputIsRejectedWith(/finite integer/i);
    fractional.thenInputIsRejectedWith(/finite integer/i);
  });

  it('should_reject_a_blank_failure_reason_when_it_is_created', () => {
    // Given (Arrange)
    const api = MoveHistoryTestAPI.create()
      .givenFailureMessage('   ');

    // When (Act)
    api
      .whenCreatingFailureReason();

    // Then (Assert)
    api
      .thenInputIsRejectedWith(/must not be empty/i);
  });

  it('should_treat_identical_undo_limits_and_random_snapshots_as_equal', () => {
    // Given (Arrange)
    const limits = MoveHistoryTestAPI.create()
      .givenUndoLimitForComparison(3);
    const snapshots = MoveHistoryTestAPI.create()
      .givenRandomSnapshotForComparison(12345);

    // When (Act)
    limits.whenComparingUndoLimits();
    snapshots.whenComparingRandomSnapshots();

    // Then (Assert)
    limits.thenValueObjectsAreEqual();
    snapshots.thenValueObjectsAreEqual();
  });
});
