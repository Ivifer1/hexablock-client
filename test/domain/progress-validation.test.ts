import { ProgressValidationMother } from '../support/progress-validation/progress-validation.mother';
import { ProgressValidationTestAPI } from '../support/progress-validation/progress-validation.test-api';

describe('Progress input validators (UC-004)', () => {
  it('should_reject_variant_identifier_when_only_whitespace_is_supplied', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create();
    api
      .givenInvalidInput(ProgressValidationMother.emptyVariant());

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_high_score_when_it_is_negative', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create();
    api
      .givenInvalidInput(ProgressValidationMother.negativeScore());

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_star_rating_when_above_three', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create();
    api
      .givenInvalidInput(ProgressValidationMother.tooManyStars());

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_star_rating_when_negative', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create();
    api
      .givenInvalidInput(ProgressValidationMother.negativeStars());

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });

  it('should_reject_level_index_when_zero', () => {
    // Given (Arrange)
    const api = ProgressValidationTestAPI.create();
    api
      .givenInvalidInput(ProgressValidationMother.zeroLevel());

    // When (Act)
    api
      .whenValidating();

    // Then (Assert)
    api
      .thenInputIsRejected();
  });
});
