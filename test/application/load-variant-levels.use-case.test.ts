import { LoadVariantLevelsTestAPI } from '../support/application/load-variant-levels.test-api';
import { LoadVariantLevelsMother } from '../support/application/load-variant-levels.mother';

describe('Load variant levels through in-memory sources', () => {
  it('should_load_fit_level_and_total_when_primary_is_available', async () => {
    // Given (Arrange)
    const api = LoadVariantLevelsTestAPI.create();
    api
      .givenSources(LoadVariantLevelsMother.onlineFit());

    // When (Act)
    await api
      .whenLoading();

    // Then (Assert)
    api
      .thenFitLoadsFromPrimary();
  });

  it('should_load_sort_level_and_total_when_primary_fails_with_503', async () => {
    // Given (Arrange)
    const api = LoadVariantLevelsTestAPI.create();
    api
      .givenSources(LoadVariantLevelsMother.unavailableSort());

    // When (Act)
    await api
      .whenLoading();

    // Then (Assert)
    api
      .thenSortLoadsFromFallback();
  });
});
