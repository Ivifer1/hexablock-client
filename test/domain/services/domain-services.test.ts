import { DomainServicesTestAPI } from '../../support/services/domain-services.test-api';

describe('Reusable domain services', () => {
  it('should_coordinate_score_events_and_status_when_executing_a_combo_winning_turn', () => {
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

  it('should_accept_placement_when_footprint_is_inside_empty_hex_cells', () => {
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

  it('should_reject_placement_when_hex_footprint_is_empty', () => {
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

  it('should_reject_placement_when_hex_footprint_contains_duplicate_cells', () => {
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

  it('should_reject_placement_when_hex_cells_are_outside_the_board', () => {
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

  it('should_reject_placement_when_hex_footprint_overlaps_an_occupied_cell', () => {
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

  it('should_accept_placement_when_triangular_footprint_is_inside_empty_cells', () => {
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

  it('should_reject_placement_when_triangular_footprint_overlaps_an_occupied_cell', () => {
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
