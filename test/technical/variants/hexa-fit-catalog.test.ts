import { FitCatalogTestAPI } from '../../support/variants/hexa-fit/fit-catalog.test-api';

describe('Fit piece source and official level data', () => {
  it('should_offer_each_fixed_piece_once_when_the_source_is_read', () => {
    // Given
    const api = FitCatalogTestAPI.create()
      .givenFixedPuzzlePieces();

    // When
    api
      .whenFixedPiecesAreRead();

    // Then
    api
      .thenFixedPiecesShouldBeOfferedOnceInOrder();
  });

  it('should_retain_valid_definitions_when_the_fifteen_official_levels_are_read', () => {
    // Given
    const api = FitCatalogTestAPI.create();

    // When
    api
      .whenOfficialCatalogIsRead();

    // Then
    api
      .thenOfficialDefinitionsShouldBeValid();
  });

  it('should_increase_figure_size_and_piece_count_when_later_levels_are_compared_with_the_first', () => {
    // Given
    const api = FitCatalogTestAPI.create();

    // When
    api
      .whenOfficialCatalogIsRead();

    // Then
    api
      .thenLaterLevelsShouldHaveLargerFiguresAndMorePieces();
  });
});
