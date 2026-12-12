import { HexBoardStoryAPI } from '../../support/board/hex-board-story-api';

describe('Hex board scenarios', () => {
  describe('arena boundaries and occupancy', () => {
    it('should_start_empty_inside_its_arena', () => {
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

    it('should_reject_a_cell_outside_the_arena', () => {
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

    it('should_report_occupied_and_empty_positions_consistently', () => {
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

    it('should_keep_occupied_and_available_positions_disjoint', () => {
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
    it('should_place_a_cell_without_changing_the_previous_arena', () => {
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

    it('should_clear_a_cell_without_changing_the_previous_arena', () => {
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

    it('should_clear_the_arena_without_changing_the_previous_full_arena', () => {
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
    it('should_group_positions_along_the_q_axis', () => {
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

    it('should_group_positions_along_the_r_axis', () => {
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

    it('should_group_positions_along_the_s_axis', () => {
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

    it('should_order_positions_along_each_q_axis_line', () => {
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
