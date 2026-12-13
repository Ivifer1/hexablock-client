import { LocalLevelSourcesMother } from '../../support/adapters/local-level-sources/local-level-sources.mother';
import { LocalLevelSourcesTestAPI } from '../../support/adapters/local-level-sources/local-level-sources.test-api';

describe('Local level source adapter catalog coverage', () => {
  it('should_provide_fifteen_fit_levels_when_level_three_is_loaded', () => {
    // Given (Arrange)
    const api = LocalLevelSourcesTestAPI.create();
    api
      .givenSource(LocalLevelSourcesMother.fit());

    // When (Act)
    api
      .whenLoading();

    // Then (Assert)
    api
      .thenFitCatalogIsAvailable();
  });

  it('should_provide_ten_sort_levels_when_level_two_is_loaded', () => {
    // Given (Arrange)
    const api = LocalLevelSourcesTestAPI.create();
    api
      .givenSource(LocalLevelSourcesMother.sort());

    // When (Act)
    api
      .whenLoading();

    // Then (Assert)
    api
      .thenSortCatalogIsAvailable();
  });
});
