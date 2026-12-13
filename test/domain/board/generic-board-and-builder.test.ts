import { BoardBuilderStoryAPI } from '../../support/board/board-builder-story-api';

describe('Generic board-building stories', () => {
  it('should_build_and_query_a_triangular_board_when_configured_with_triangle_geometry', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api
      .givenTriangleBoard();

    // When (Act)
    api
      .whenBuildingBoard();

    // Then (Assert)
    api
      .thenTriangleBoardHasItsPreloadedCells();
  });

  it('should_reject_board_construction_when_required_shape_is_missing', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api
      .givenBoardWithoutShape();

    // When (Act)
    api
      .whenBuildingBoard();

    // Then (Assert)
    api
      .thenRequiredBoardDetailsAreReported();
  });

  it('should_reject_board_construction_when_required_topology_is_missing', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api
      .givenBoardWithoutTopology();

    // When (Act)
    api
      .whenBuildingBoard();

    // Then (Assert)
    api
      .thenRequiredBoardDetailsAreReported();
  });

  it('should_build_a_hex_board_with_its_cells_when_configured_with_hex_geometry', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api
      .givenHexBoard();

    // When (Act)
    api
      .whenBuildingBoard();

    // Then (Assert)
    api
      .thenHexBoardHasItsCells();
  });

  it('should_reject_cell_placement_when_coordinate_is_outside_the_hex_board', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api
      .givenOutOfBoundsCell();

    // When (Act)
    api
      .whenBuildingBoard();

    // Then (Assert)
    api
      .thenOutOfBoundsCellIsRejected();
  });

  it('should_build_a_regular_triangle_when_using_triangle_geometry_factory', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api
      .givenRegularTriangle();

    // When (Act)
    api
      .whenBuildingBoard();

    // Then (Assert)
    api
      .thenRegularTriangleHasTheRequestedShape();
  });

  it('should_build_a_regular_hexagon_when_using_hex_geometry_factory', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api
      .givenRegularHexagon();

    // When (Act)
    api
      .whenBuildingBoard();

    // Then (Assert)
    api
      .thenRegularHexagonHasTheRequestedShape();
  });


  it('should_transition_a_cell_between_empty_and_occupied_when_placed_and_cleared', () => {
    // Given (Arrange)
    const api = BoardBuilderStoryAPI.create();
    api
      .givenCellTransition();

    // When (Act)
    api
      .whenBuildingBoard();

    // Then (Assert)
    api
      .thenCellCanBePlacedAndCleared();
  });
});
