import { DomainServicesTestAPI } from '../../support/services/domain-services.test-api';

describe('Reusable domain services', () => {
  it('should_coordinate_a_combo_winning_turn', () => {
    // Given (Arrange)
    const api = DomainServicesTestAPI.create()
      .givenAComboReadyTurn();

    // When (Act)
    api
      .whenExecutingTheComboWinningTurn();

    // Then (Assert)
    api
      .thenTheTurnContainsExpectedScoreEventsAndStatus();
  });

  it('should_accept_a_footprint_inside_empty_hex_cells', () => {
    // Given (Arrange)
    const api = DomainServicesTestAPI.create()
      .givenAHexFootprintInsideEmptyCells();

    // When (Act)
    api
      .whenValidatingThePlacement();

    // Then (Assert)
    api
      .thenThePlacementIsAccepted();
  });

  it('should_reject_an_empty_hex_footprint', () => {
    // Given (Arrange)
    const api = DomainServicesTestAPI.create()
      .givenAnEmptyHexFootprint();

    // When (Act)
    api
      .whenValidatingThePlacement();

    // Then (Assert)
    api
      .thenThePlacementIsRejected();
  });

  it('should_reject_duplicate_hex_cells', () => {
    // Given (Arrange)
    const api = DomainServicesTestAPI.create()
      .givenADuplicatedHexCell();

    // When (Act)
    api
      .whenValidatingThePlacement();

    // Then (Assert)
    api
      .thenThePlacementIsRejected();
  });

  it('should_reject_hex_cells_outside_the_board', () => {
    // Given (Arrange)
    const api = DomainServicesTestAPI.create()
      .givenAHexCellOutsideTheBoard();

    // When (Act)
    api
      .whenValidatingThePlacement();

    // Then (Assert)
    api
      .thenThePlacementIsRejected();
  });

  it('should_reject_a_hex_footprint_overlapping_an_occupied_cell', () => {
    // Given (Arrange)
    const api = DomainServicesTestAPI.create()
      .givenAHexFootprintOverlappingAnOccupiedCell();

    // When (Act)
    api
      .whenValidatingThePlacement();

    // Then (Assert)
    api
      .thenThePlacementIsRejected();
  });

  it('should_validate_a_placement_on_a_triangular_board', () => {
    // Given (Arrange)
    const api = DomainServicesTestAPI.create()
      .givenATriangularFootprintInsideTheBoard();

    // When (Act)
    api
      .whenValidatingThePlacement();

    // Then (Assert)
    api
      .thenThePlacementIsAccepted();
  });

  it('should_reject_a_triangular_footprint_overlapping_an_occupied_cell', () => {
    // Given (Arrange)
    const api = DomainServicesTestAPI.create()
      .givenATriangularFootprintOverlappingAnOccupiedCell();

    // When (Act)
    api
      .whenValidatingThePlacement();

    // Then (Assert)
    api
      .thenThePlacementIsRejected();
  });
});
