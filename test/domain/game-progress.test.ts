import { GameProgressTestAPI } from '../support/progress/game-progress.test-api';

describe('Game progress evolution (UC-004)', () => {
  it('should_start_without_a_score_or_completed_levels_when_progress_is_created', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenNewProgress();

    // When (Act)
    api
      .whenProgressIsRead();

    // Then (Assert)
    api
      .thenBestScoreIs(0)
      .thenCompletedLevelsAre([])
      .thenCompletedLevelCountIs(0);
  });

  it('should_raise_the_best_score_when_a_higher_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenBestScore(120)
      .givenScoreCandidate(250);

    // When (Act)
    api
      .whenSavingBestScore();

    // Then (Assert)
    api
      .thenBestScoreIs(250);
  });

  it('should_keep_the_best_score_when_a_lower_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenBestScore(250)
      .givenScoreCandidate(120);

    // When (Act)
    api
      .whenSavingBestScore();

    // Then (Assert)
    api
      .thenBestScoreIs(250);
  });

  it('should_keep_the_best_score_when_an_equal_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenBestScore(250)
      .givenScoreCandidate(250);

    // When (Act)
    api
      .whenSavingBestScore();

    // Then (Assert)
    api
      .thenBestScoreIs(250);
  });

  it('should_raise_a_level_rating_when_a_better_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenCompletedLevel(2, 1)
      .givenLevelResult(2, 3);

    // When (Act)
    api
      .whenSavingLevelResult();

    // Then (Assert)
    api
      .thenLevelHasStars(2, 3);
  });

  it('should_keep_a_level_rating_when_a_lower_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenCompletedLevel(2, 3)
      .givenLevelResult(2, 1);

    // When (Act)
    api
      .whenSavingLevelResult();

    // Then (Assert)
    api
      .thenLevelHasStars(2, 3);
  });

  it('should_keep_a_level_rating_when_an_equal_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenCompletedLevel(2, 2)
      .givenLevelResult(2, 2);

    // When (Act)
    api
      .whenSavingLevelResult();

    // Then (Assert)
    api
      .thenLevelHasStars(2, 2);
  });

  it('should_list_completed_levels_once_in_ascending_order_when_results_are_saved_out_of_order', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenNewProgress()
      .givenPreparedLevelResults([
        { level: 5, stars: 1 },
        { level: 2, stars: 3 },
        { level: 5, stars: 2 },
      ]);

    // When (Act)
    api
      .whenSavingPreparedLevelResults();

    // Then (Assert)
    api
      .thenCompletedLevelsAre([2, 5])
      .thenCompletedLevelCountIs(2)
      .thenLevelHasStars(5, 2);
  });

  it('should_preserve_completed_levels_when_the_best_score_changes', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenScoreAndCompletedLevel(100, 3, 2)
      .givenScoreCandidate(200);

    // When (Act)
    api
      .whenSavingBestScore();

    // Then (Assert)
    api
      .thenBestScoreIs(200)
      .thenCompletedLevelsAre([3])
      .thenLevelHasStars(3, 2);
  });

  it('should_preserve_the_best_score_when_a_level_result_changes', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenScoreAndCompletedLevel(200, 3, 1)
      .givenLevelResult(3, 2);

    // When (Act)
    api
      .whenSavingLevelResult();

    // Then (Assert)
    api
      .thenBestScoreIs(200)
      .thenLevelHasStars(3, 2);
  });

  it('should_preserve_other_level_ratings_when_one_level_result_changes', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenNewProgress()
      .givenPreparedLevelResults([
        { level: 1, stars: 3 },
        { level: 4, stars: 1 },
        { level: 4, stars: 2 },
      ]);

    // When (Act)
    api
      .whenSavingPreparedLevelResults();

    // Then (Assert)
    api
      .thenLevelHasStars(1, 3)
      .thenLevelHasStars(4, 2)
      .thenCompletedLevelsAre([1, 4]);
  });

  it('should_accept_zero_score_and_zero_stars_for_the_first_level_when_progress_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenNewProgress()
      .givenPreparedProgressResults(0, [{ level: 1, stars: 0 }]);

    // When (Act)
    api
      .whenSavingPreparedProgressResults();

    // Then (Assert)
    api
      .thenBestScoreIs(0)
      .thenLevelHasStars(1, 0)
      .thenCompletedLevelsAre([1]);
  });

  it('should_reject_a_fractional_score_when_a_best_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenNewProgress()
      .givenScoreCandidate(1.5);

    // When (Act)
    api
      .whenSavingBestScore();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_a_fractional_level_when_a_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenNewProgress()
      .givenLevelResult(1.5, 2);

    // When (Act)
    api
      .whenSavingLevelResult();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_fractional_stars_when_a_result_is_saved', () => {
    // Given (Arrange)
    const api = GameProgressTestAPI.create()
      .givenNewProgress()
      .givenLevelResult(1, 1.5);

    // When (Act)
    api
      .whenSavingLevelResult();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });
});
