import { LevelTestAPI } from '../../support/level/level.test-api';

describe('Level construction and initial board behavior', () => {
  it('should_build_a_hex_level_and_initialize_its_board', () => {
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

  it('should_initialize_a_triangular_level_without_hex_specific_assumptions', () => {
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

  it('should_reject_a_level_without_pieces_or_goals', () => {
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

  it('should_reject_an_initial_tile_outside_the_board_shape', () => {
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

  it('should_reject_two_initial_tiles_assigned_to_the_same_cell', () => {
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
