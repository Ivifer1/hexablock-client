import { BoardBuilderStoryAPI } from '../../support/board/board-builder-story-api';

describe('Generic board-building stories', () => {
  it('should_build_and_query_a_triangular_board', () => {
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

  it('should_reject_a_board_without_its_required_shape', () => {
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

  it('should_reject_a_board_without_its_required_topology', () => {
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

  it('should_build_a_hex_board_with_its_cells', () => {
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

  it('should_reject_a_cell_outside_the_hex_board', () => {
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

  it('should_build_a_regular_triangle_from_its_geometry', () => {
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

  it('should_build_a_regular_hexagon_from_its_geometry', () => {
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


  it('should_transition_a_cell_from_empty_to_occupied_and_back', () => {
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
