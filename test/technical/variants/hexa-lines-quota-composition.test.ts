import { QuotaLinesPieceSourceTestAPI } from '../../support/quota-lines/quota-lines-piece-source.test-api';

describe('Hexa Lines quota source composition', () => {
  it('should_compose_the_quota_source_into_a_started_lines_game', () => {
    // Given (Arrange)
    const api = QuotaLinesPieceSourceTestAPI.create().givenTheLinesVariantFactory();

    // When (Act)
    api.whenStartingANewLinesGame();

    // Then (Assert)
    api.thenTheFactoryStartsWithAQuotaBasedTray();
  });
});
