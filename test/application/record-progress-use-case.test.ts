import { RecordProgressTestAPI } from '../support/application/record-progress.test-api';
import { RecordProgressMother } from '../support/application/record-progress.mother';

describe('Record completed game progress (UC-004)', () => {
  it('should_save_score_completed_level_and_stars_when_player_wins', async () => {
    // Given (Arrange)
    const api = RecordProgressTestAPI.create();
    api
      .givenResult(RecordProgressMother.victory());

    // When (Act)
    await api
      .whenRecording();

    // Then (Assert)
    api
      .thenVictorySavesScoreAndStars();
  });

  it('should_preserve_score_and_stars_without_writing_when_result_is_weaker', async () => {
    // Given (Arrange)
    const api = RecordProgressTestAPI.create();
    api
      .givenResult(RecordProgressMother.weakerVictory());

    // When (Act)
    await api
      .whenRecording();

    // Then (Assert)
    api
      .thenExistingMaximaArePreservedWithoutWrites();
  });

  it('should_save_better_score_without_completing_level_when_player_loses', async () => {
    // Given (Arrange)
    const api = RecordProgressTestAPI.create();
    api
      .givenResult(RecordProgressMother.defeat());

    // When (Act)
    await api
      .whenRecording();

    // Then (Assert)
    api
      .thenDefeatImprovesScoreWithoutCompletingLevel();
  });

  it('should_return_computed_result_and_error_when_repository_cannot_save', async () => {
    // Given (Arrange)
    const api = RecordProgressTestAPI.create();
    api
      .givenResult(RecordProgressMother.unavailableRepository());

    // When (Act)
    await api
      .whenRecording();

    // Then (Assert)
    api
      .thenStorageFailureKeepsCalculatedResult();
  });

  it('should_reject_without_writing_when_game_is_still_active', async () => {
    // Given (Arrange)
    const api = RecordProgressTestAPI.create();
    api
      .givenResult(RecordProgressMother.activeGame());

    // When (Act)
    await api
      .whenRecording();

    // Then (Assert)
    api
      .thenActiveGameIsRejected();
  });
});
