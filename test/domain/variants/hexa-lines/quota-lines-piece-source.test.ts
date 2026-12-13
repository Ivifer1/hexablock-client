import { QuotaLinesPieceSourceTestAPI } from '../../../support/quota-lines/quota-lines-piece-source.test-api';

describe('Hexa Lines piece catalog and difficulty behavior', () => {
  it('should_supply_unique_pieces_with_varied_footprints_when_building_expanded_lines_catalog', () => {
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

  it('should_increase_large_piece_quota_when_trays_progress_through_difficulty_stages', () => {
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

  it('should_repeat_identical_tray_sequences_when_using_the_same_random_seed', () => {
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
