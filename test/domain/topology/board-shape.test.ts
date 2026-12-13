import { TopologyStoryAPI } from '../../support/topology/topology-story-api';

describe('Board arena scenarios', () => {
  describe('variant arenas', () => {
    it('should_create_a_single_cell_arena_at_radius_zero', () => {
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

    it('should_create_the_expected_sort_and_merge_arena', () => {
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

    it('should_create_the_expected_lines_arena', () => {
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

    it('should_reject_a_negative_arena_radius', () => {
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
    it('should_create_the_exact_fit_figure', () => {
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

    it('should_deduplicate_repeated_positions_in_a_custom_figure', () => {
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

    it('should_reject_a_custom_figure_without_positions', () => {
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
