import { HexBoardStoryAPI } from '../../support/board/hex-board-story-api';

describe('Hex board scenarios', () => {
  describe('arena boundaries and occupancy', () => {
    it('should_start_empty_when_arena_is_created', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenEmptyArena();

      // When (Act)
      api
        .whenInspectingArena();

      // Then (Assert)
      api
        .thenArenaIsEmpty();
    });

    it('should_reject_placement_when_cell_is_outside_the_arena', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenEmptyArena();

      // When (Act)
      api
        .whenPlacingOutsideArena();

      // Then (Assert)
      api
        .thenPlacementIsRejectedOutsideArena();
    });

    it('should_report_occupied_and_empty_positions_consistently_when_a_cell_is_placed', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenArenaWithCell(1, 0, 'c1');

      // When (Act)
      api
        .whenInspectingArena();

      // Then (Assert)
      api
        .thenOccupancyMatchesCellAvailability();
    });

    it('should_report_when_every_position_is_occupied', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenFullArena();

      // When (Act)
      api
        .whenInspectingArena();

      // Then (Assert)
      api
        .thenArenaIsFull();
    });

    it('should_keep_occupied_and_available_positions_disjoint_when_cells_are_placed', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenArenaWithTwoCells();

      // When (Act)
      api
        .whenInspectingArena();

      // Then (Assert)
      api
        .thenOccupiedAndEmptyCellsAreDisjoint();
    });
  });

  describe('immutable board changes', () => {
    it('should_create_new_snapshot_without_mutating_previous_arena_when_cell_is_placed', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenEmptyArena();

      // When (Act)
      api
        .whenPlacingCell();

      // Then (Assert)
      api
        .thenPlacementCreatesANewSnapshot();
    });

    it('should_create_new_snapshot_without_mutating_previous_arena_when_cell_is_cleared', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenArenaWithCell(1, -1, 'c1');

      // When (Act)
      api
        .whenClearingCell();

      // Then (Assert)
      api
        .thenClearingCreatesANewSnapshot();
    });

    it('should_create_empty_snapshot_without_mutating_previous_arena_when_arena_is_cleared', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenFullArena();

      // When (Act)
      api
        .whenClearingArena();

      // Then (Assert)
      api
        .thenArenaIsClearedWithoutChangingPriorSnapshot();
    });
  });

  describe('spatial lines', () => {
    it('should_group_positions_along_the_q_axis_when_listing_q_lines', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenEmptyArena();

      // When (Act)
      api
        .whenListingQAxisLines();

      // Then (Assert)
      api
        .thenQAxisLinesCoverTheArena();
    });

    it('should_group_positions_along_the_r_axis_when_listing_r_lines', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenEmptyArena();

      // When (Act)
      api
        .whenListingRAxisLines();

      // Then (Assert)
      api
        .thenRAxisLinesCoverTheArena();
    });

    it('should_group_positions_along_the_s_axis_when_listing_s_lines', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenEmptyArena();

      // When (Act)
      api
        .whenListingSAxisLines();

      // Then (Assert)
      api
        .thenSAxisLinesCoverTheArena();
    });

    it('should_order_positions_along_each_q_axis_line_when_listing_q_lines', () => {
      // Given (Arrange)
      const api = HexBoardStoryAPI.create();
      api
        .givenEmptyArena();

      // When (Act)
      api
        .whenListingQAxisLines();

      // Then (Assert)
      api
        .thenQAxisCellsAreOrdered();
    });
  });
});
