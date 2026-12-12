import { ProgressValidationTestAPI } from '../support/progress-validation/progress-validation.test-api';

describe('Progress input validators (UC-004)', () => {
  it('should_reject_variant_identifier_when_only_whitespace_is_supplied', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create()
      .givenBlankVariantIdentifier();

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_high_score_when_it_is_negative', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create()
      .givenNegativeHighScore();

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_star_rating_when_above_three', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create()
      .givenStarsAboveMaximum();

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_star_rating_when_negative', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create()
      .givenNegativeStars();

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_level_index_when_zero', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create()
      .givenLevelZero();

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });
});
