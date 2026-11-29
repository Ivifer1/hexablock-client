import { RecordProgressTestAPI } from '../_support/application/record-progress-test-api';

describe('UC-004 RecordProgressUseCase & Progress Value Objects', () => {
  describe('Progress Value Object Invariants', () => {
    it('should_reject_invalid_primitive_inputs_when_constructing_progress_value_objects', () => {
      // Given (Arrange)
      const api = RecordProgressTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenCreatingInvalidVariantId('   ').errorMessage).toMatch(/must not be empty/i);
      expect(api.whenCreatingInvalidHighScore(-5).errorMessage).toMatch(/non-negative integer/i);
      expect(api.whenCreatingInvalidStarRating(4).errorMessage).toMatch(/between 0 and 3/i);
      expect(api.whenCreatingInvalidStarRating(-1).errorMessage).toMatch(/between 0 and 3/i);
      expect(api.whenCreatingInvalidLevelIndex(0).errorMessage).toMatch(/positive integer/i);
    });
  });

  describe('UC-004 Main Flow & Business Rules', () => {
    it('should_save_new_high_score_and_completed_level_stars_when_player_wins_level', async () => {
      // Given (Arrange)
      const api = RecordProgressTestAPI.create();

      // When (Act)
      await api.whenRecordingVictory({
        variant: 'mode-alpha',
        score: 250,
        level: 1,
        stars: 3,
      });

      // Then (Assert)
      expect(api.isNewRecord).toBe(true);
      expect(api.wasSaved).toBe(true);
      expect(api.responseBestScore).toBe(250);
      expect(api.responseCompletedCount).toBe(1);
      expect(api.responseStarsForLevel(1)).toBe(3);
      expect(api.storedBestScoreFor('mode-alpha')).toBe(250);
      expect(api.storedHasCompletedLevel('mode-alpha', 1)).toBe(true);
    });

    it('should_keep_existing_record_without_saving_when_result_does_not_improve_progress', async () => {
      // Given (Arrange)
      const api = RecordProgressTestAPI.create().givenExistingProgress({
        variant: 'mode-alpha',
        bestScore: 500,
        completedLevel: 1,
        stars: 3,
      });

      // When (Act)
      await api.whenRecordingVictory({
        variant: 'mode-alpha',
        score: 300,
        level: 1,
        stars: 2,
      });

      // Then (Assert)
      expect(api.isNewRecord).toBe(false);
      expect(api.wasSaved).toBe(false);
      expect(api.responseBestScore).toBe(500);
      expect(api.responseStarsForLevel(1)).toBe(3);
      expect(api.repositoryWriteCount).toBe(0);
    });

    it('should_not_mark_level_completed_when_player_is_defeated_on_a_level', async () => {
      // Given (Arrange)
      const api = RecordProgressTestAPI.create().givenExistingProgress({
        variant: 'mode-beta',
        bestScore: 100,
      });

      // When (Act)
      await api.whenRecordingDefeat({
        variant: 'mode-beta',
        score: 120,
        level: 2,
      });

      // Then (Assert)
      expect(api.isNewRecord).toBe(true);
      expect(api.wasSaved).toBe(true);
      expect(api.responseBestScore).toBe(120);
      expect(api.responseCompletedCount).toBe(0);
      expect(api.storedHasCompletedLevel('mode-beta', 2)).toBe(false);
    });

    it('should_preserve_calculated_result_and_report_error_when_repository_is_unavailable', async () => {
      // Given (Arrange)
      const api = RecordProgressTestAPI.create()
        .givenExistingProgress({ variant: 'mode-gamma', bestScore: 100 })
        .givenRepositoryUnavailableOnSave();

      // When (Act)
      await api.whenRecordingVictory({
        variant: 'mode-gamma',
        score: 400,
      });

      // Then (Assert)
      expect(api.isNewRecord).toBe(true);
      expect(api.wasSaved).toBe(false);
      expect(api.persistenceError).toMatch(/unavailable/i);
      expect(api.responseBestScore).toBe(400);
      expect(api.storedBestScoreFor('mode-gamma')).toBe(100);
    });

    it('should_reject_recording_progress_when_game_status_is_still_playing', async () => {
      // Given (Arrange)
      const api = RecordProgressTestAPI.create();

      // When (Act)
      await api.whenRecordingActiveGame('mode-alpha', 50);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/still in progress/i);
    });
  });
});
