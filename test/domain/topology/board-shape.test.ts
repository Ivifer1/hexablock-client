import { TopologyStoryAPI } from '../../support/topology/topology-story-api';

describe('Board arena scenarios', () => {
  describe('variant arenas', () => {
    it('should_create_a_single_cell_arena_when_radius_is_zero', () => {
      // Given (Arrange)
      const api = TopologyStoryAPI.create();
      api
        .givenSingleCellArena();

      // When (Act)
      api
        .whenBuildingOrInspectingShape();

      // Then (Assert)
      api
        .thenArenaContainsOnlyOrigin();
    });

    it('should_create_the_expected_sort_and_merge_arena_when_radius_is_two', () => {
      // Given (Arrange)
      const api = TopologyStoryAPI.create();
      api
        .givenSortArena();

      // When (Act)
      api
        .whenBuildingOrInspectingShape();

      // Then (Assert)
      api
        .thenSortArenaHasCorrectBoundary();
    });

    it('should_create_the_expected_lines_arena_when_radius_is_four', () => {
      // Given (Arrange)
      const api = TopologyStoryAPI.create();
      api
        .givenLinesArena();

      // When (Act)
      api
        .whenBuildingOrInspectingShape();

      // Then (Assert)
      api
        .thenLinesArenaHasCorrectBoundary();
    });

    it('should_reject_arena_creation_when_radius_is_negative', () => {
      // Given (Arrange)
      const api = TopologyStoryAPI.create();
      api
        .givenInvalidRadius(-1);

      // When (Act)
      api
        .whenBuildingOrInspectingShape();

      // Then (Assert)
      api
        .thenInvalidArenaIsRejected();
    });
  });

  describe('custom puzzle figures', () => {
    it('should_create_the_exact_fit_figure_when_building_from_custom_coordinates', () => {
      // Given (Arrange)
      const api = TopologyStoryAPI.create();
      api
        .givenFitFigure();

      // When (Act)
      api
        .whenBuildingOrInspectingShape();

      // Then (Assert)
      api
        .thenFitFigureContainsExactlyItsCells();
    });

    it('should_deduplicate_repeated_positions_when_building_a_custom_figure', () => {
      // Given (Arrange)
      const api = TopologyStoryAPI.create();

      api

        .givenFigureWithRepeatedPositions();

      // When (Act)
      api
        .whenBuildingOrInspectingShape();

      // Then (Assert)
      api
        .thenRepeatedCoordinatesAreDeduplicated();
    });

    it('should_reject_custom_figure_creation_when_positions_list_is_empty', () => {
      // Given (Arrange)
      const api = TopologyStoryAPI.create();

      api

        .givenEmptyFigure();

      // When (Act)
      api
        .whenBuildingOrInspectingShape();

      // Then (Assert)
      api
        .thenEmptyFigureIsRejected();
    });
  });

  describe('arena boundary protection', () => {
    it('should_keep_the_arena_unchanged_when_exported_positions_are_modified', () => {
      // Given (Arrange)
      const api = TopologyStoryAPI.create();
      api
        .givenSmallArena();

      // When (Act)
      api
        .whenBuildingOrInspectingShape();

      // Then (Assert)
      api
        .thenArenaCoordinatesRemainProtected();
    });
  });
});
