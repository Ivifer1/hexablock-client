import { LevelTestAPI } from '../../support/level/level.test-api';

describe('Level construction and initial board behavior', () => {
  it('should_build_a_hex_level_and_initialize_its_board_when_definition_is_valid', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create()
      .givenAValidHexLevelWithInitialTiles();

    // When (Act)
    api
      .whenBuildingAndInitializingAHexLevel();

    // Then (Assert)
    api
      .thenTheHexLevelAndInitialBoardContainExpectedTiles();
  });

  it('should_initialize_a_triangular_level_when_using_triangle_geometry', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create()
      .givenATriangularLevelWithInitialTiles();

    // When (Act)
    api
      .whenBuildingAndInitializingATriangularLevel();

    // Then (Assert)
    api
      .thenTheTriangularBoardContainsItsInitialTile();
  });

  it('should_reject_level_construction_when_pieces_and_goals_are_missing', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create()
      .givenAnEmptyLevel();

    // When (Act)
    api
      .whenBuildingTheLevel();

    // Then (Assert)
    api
      .thenLevelConstructionIsRejectedForTheGivenReason();
  });

  it('should_reject_level_construction_when_an_initial_tile_is_outside_board_shape', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create()
      .givenAnOutOfBoundsInitialTile();

    // When (Act)
    api
      .whenBuildingTheLevel();

    // Then (Assert)
    api
      .thenLevelConstructionIsRejectedForTheGivenReason();
  });

  it('should_reject_level_construction_when_duplicate_initial_tiles_share_a_cell', () => {
    // Given (Arrange)
    const api = LevelTestAPI.create()
      .givenDuplicateInitialTiles();

    // When (Act)
    api
      .whenBuildingTheLevel();

    // Then (Assert)
    api
      .thenLevelConstructionIsRejectedForTheGivenReason();
  });

});
