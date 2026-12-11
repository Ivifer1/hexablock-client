import { SortCatalogTestAPI } from '../../support/variants/hexa-sort/sort-catalog.test-api';

describe('Sort technical catalog and generation checks', () => {
  it('should_repeat_valid_offers_when_sources_share_a_seed', () => {
    // Given (Arrange)
    const api = SortCatalogTestAPI.create()
      .givenSameSeedForTwoSources();

    // When (Act)
    api
      .whenTenOffersAreDrawn();

    // Then (Assert)
    api
      .thenOffersShouldMatchAndRespectThePaletteAndHeights();
  });

  it('should_retain_valid_definitions_when_official_catalog_is_read', () => {
    // Given (Arrange)
    const api = SortCatalogTestAPI.create()
      .givenOfficialLevels();

    // When (Act)
    api
      .whenCatalogIsRead();

    // Then (Assert)
    api
      .thenDefinitionsAndInitialPilesShouldBeValid();
  });

  it('should_increase_holes_when_later_levels_are_selected', () => {
    // Given (Arrange)
    const api = SortCatalogTestAPI.create()
      .givenOfficialLevels();

    // When (Act)
    api
      .whenCatalogIsRead();

    // Then (Assert)
    api
      .thenLaterBoardsShouldHaveMoreHolesAndRetainStartingPiles();
  });

});
