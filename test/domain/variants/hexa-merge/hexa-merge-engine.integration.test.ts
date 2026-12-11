import { MergeTestAPI } from '../../../support/variants/hexa-merge/merge.test-api';
import { MergeMother } from '../../../support/variants/hexa-merge/merge.mother';

describe('Hexa Merge sessions and latest-move history (UC-001..UC-003)', () => {
  it('should_start_reproducibly_with_two_tiles_when_seed_is_99', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenStandardSeed(99);

    // When (Act)
    api
      .whenStarting();

    // Then (Assert)
    api
      .thenStandardSessionIsReproducible();
  });

  it('should_retain_only_one_undo_when_second_move_is_played', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.secondMove());

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenOnlyOneUndoIsStored();
  });

  it('should_restore_board_score_and_randomness_when_latest_move_is_undone', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.twoMovesPlayed());

    // When (Act)
    api
      .whenUndoing();

    // Then (Assert)
    api
      .thenOnlyLatestMoveIsRestored();
  });

  it('should_reject_without_effects_when_undo_has_already_been_used', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenLatestMoveAlreadyUndone(MergeMother.twoMovesPlayed());

    // When (Act)
    api
      .whenUndoing();

    // Then (Assert)
    api
      .thenSecondUndoIsRejected();
  });

  it('should_reproduce_board_and_spawn_when_undone_slide_is_replayed', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenLatestMoveAlreadyUndone(MergeMother.moveToReplay());

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenReplayRestoresTheSameSpawn();
  });

});
