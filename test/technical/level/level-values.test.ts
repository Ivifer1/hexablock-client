import { LevelTestAPI } from '../../support/level/level.test-api';

describe('Level value object technical invariants', () => {
  it('should_compare_level_ids_by_variant_and_number', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create().givenMatchingLevelIdentifiers();

    // When (Act)
    api.whenComparingLevelIdentifiers();

    // Then (Assert)
    api.thenTheIdentifiersAreEqual();
  });

  it('should_reject_a_blank_goal_type', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create().givenAnEmptyGoalType();

    // When (Act)
    api.whenCreatingTheGoal();

    // Then (Assert)
    api.thenGoalCreationIsRejected();
  });

  it('should_reject_a_zero_goal_target', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create().givenANonPositiveGoalTarget();

    // When (Act)
    api.whenCreatingTheGoal();

    // Then (Assert)
    api.thenGoalCreationIsRejected();
  });

  it('should_reject_a_negative_goal_target', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create().givenANegativeGoalTarget();

    // When (Act)
    api.whenCreatingTheGoal();

    // Then (Assert)
    api.thenGoalCreationIsRejected();
  });
});
