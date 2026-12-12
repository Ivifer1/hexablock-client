import { LinesCatalogTestAPI } from '../../support/variants/hexa-lines/lines-catalog.test-api';

describe('Lines piece catalog and Builder validation', () => {
  it('should_provide_the_standard_pieces_when_the_catalog_is_created', () => {
    // Given
    const api = LinesCatalogTestAPI.create();

    // When
    api
      .whenCatalogIsCreated();

    // Then
    api
      .thenCatalogShouldContainStandardPieces();
  });

  it('should_reject_the_piece_when_a_cell_is_repeated', () => {
    // Given
    const api = LinesCatalogTestAPI.create()
      .givenPieceWithRepeatedCell();

    // When
    api
      .whenPieceIsBuilt();

    // Then
    api
      .thenRepeatedCellShouldBeRejected();
  });
});
