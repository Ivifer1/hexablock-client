import { StandardGamePipelineTestAPI } from '../../support/technical/composition/standard-game-pipeline.test-api';

describe('Classic variant AOP wiring through composition root', () => {
  it('should_log_start_duration_and_completion_when_four_classic_variants_start', async () => {
    // Given (Arrange)
    const api = StandardGamePipelineTestAPI.create();
    api
      .givenFourClassicVariants();

    // When (Act)
    await api
      .whenStartingAllVariants();

    // Then (Assert)
    api
      .thenEveryVariantUsesStandardAspects();
  });
});
