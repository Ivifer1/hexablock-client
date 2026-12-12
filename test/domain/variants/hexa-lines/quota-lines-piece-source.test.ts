import { QuotaLinesPieceSourceTestAPI } from '../../../support/quota-lines/quota-lines-piece-source.test-api';

describe('Hexa Lines piece catalog and difficulty behavior', () => {
  it('should_supply_a_catalog_of_unique_pieces_with_varied_footprints', () => {
    // Given (Arrange)
    const api = QuotaLinesPieceSourceTestAPI.create()
      .givenTheExpandedLinesCatalog();

    // When (Act)
    api
      .whenCheckingCatalogConstraints();

    // Then (Assert)
    api
      .thenTheCatalogContainsTwentyFiveUniquePiecesOfOneToFiveCells();
  });

  it('should_increase_the_quota_of_large_pieces_as_trays_progress', () => {
    // Given (Arrange)
    const api = QuotaLinesPieceSourceTestAPI.create()
      .givenAnIncreasingDifficultyRun();

    // When (Act)
    api
      .whenDrawingTenTraysAcrossDifficultyStages();

    // Then (Assert)
    api
      .thenTheTrayQuotasIncreaseWithDifficulty();
  });

  it('should_repeat_tray_sequences_for_the_same_seed', () => {
    // Given (Arrange)
    const api = QuotaLinesPieceSourceTestAPI.create()
      .givenTwoSourcesWithTheSameRandomSeed();

    // When (Act)
    api
      .whenDrawingTheSameTraySequenceTwice();

    // Then (Assert)
    api
      .thenTheTraySequenceIsRepeatable();
  });

});
