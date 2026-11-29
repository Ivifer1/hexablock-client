import { HexBoardTestAPI } from '../../_support/board/hex-board-test-api';

describe('HexBoard<TCell> Aggregate Root (Invariants & Spatial Line Queries)', () => {
  describe('initialization and boundary containment invariants', () => {
    it('should_initialize_empty_radius_2_arena_matching_shape_capacity', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create();

      // When (Act)
      api.givenEmptyRadius2Arena();

      // Then (Assert)
      expect(api.currentSummary.cellCount).toBe(19);
      expect(api.currentSummary.occupiedCount).toBe(0);
      expect(api.currentSummary.emptyCount).toBe(19);
      expect(api.currentSummary.isFull).toBe(false);
      expect(api.occupiedEntriesSummary).toHaveLength(0);
      expect(api.emptyCoordKeys).toHaveLength(19);
    });

    it('should_reject_cell_placement_outside_arena_boundaries', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenEmptyRadius2Arena();

      // When (Act)
      api.whenAttemptingPlacementOutsideArena('c1');

      // Then (Assert)
      expect(api.errorMessage).toMatch(/outside/i);
    });
  });

  describe('immutability and pure state snapshot transitions (UC-002, UC-003)', () => {
    it('should_return_new_board_snapshot_without_mutating_prior_board_when_placing_cell', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenEmptyRadius2Arena();

      // When (Act)
      api.whenPlacingCellAt(0, 0, 'center-cell');

      // Then (Assert)
      expect(api.isNewInstanceCreated).toBe(true);
      expect(api.cellIdAt(0, 0, true)).toBeUndefined();
      expect(api.previousSummary.occupiedCount).toBe(0);
      expect(api.cellIdAt(0, 0)).toBe('center-cell');
      expect(api.currentSummary.occupiedCount).toBe(1);
      expect(api.currentSummary.emptyCount).toBe(18);
    });

    it('should_return_new_board_snapshot_without_mutating_prior_board_when_clearing_cell', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenArenaWithOccupiedCell(1, -1, 'c1');

      // When (Act)
      api.whenClearingCellAt(1, -1);

      // Then (Assert)
      expect(api.isNewInstanceCreated).toBe(true);
      expect(api.cellIdAt(1, -1, true)).toBe('c1');
      expect(api.previousSummary.occupiedCount).toBe(1);
      expect(api.cellIdAt(1, -1)).toBeUndefined();
      expect(api.currentSummary.occupiedCount).toBe(0);
      expect(api.currentSummary.emptyCount).toBe(19);
    });

    it('should_clear_all_cells_preserving_original_populated_snapshot', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenFullyOccupiedRadius2Arena();

      // When (Act)
      api.whenClearingEntireArena();

      // Then (Assert)
      expect(api.previousSummary.isFull).toBe(true);
      expect(api.currentSummary.occupiedCount).toBe(0);
      expect(api.currentSummary.emptyCount).toBe(19);
      expect(api.currentSummary.isFull).toBe(false);
    });
  });

  describe('occupancy consistency invariants', () => {
    it('should_accurately_report_occupied_empty_and_contained_coordinates', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenArenaWithOccupiedCell(1, 0, 'c1');

      // When (Act) & Then (Assert)
      expect(api.hasCellAt(1, 0)).toBe(true);
      expect(api.hasCellAt(5, 5)).toBe(false);
      expect(api.isOccupiedAt(1, 0)).toBe(true);
      expect(api.isEmptyAt(1, 0)).toBe(false);
      expect(api.isOccupiedAt(0, 1)).toBe(false);
      expect(api.isEmptyAt(0, 1)).toBe(true);
    });

    it('should_report_arena_full_when_zero_empty_cells_remain', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create();

      // When (Act)
      api.givenFullyOccupiedRadius2Arena();

      // Then (Assert)
      expect(api.currentSummary.isFull).toBe(true);
      expect(api.currentSummary.occupiedCount).toBe(19);
      expect(api.currentSummary.emptyCount).toBe(0);
      expect(api.emptyCoordKeys).toHaveLength(0);
      expect(api.occupiedEntriesSummary).toHaveLength(19);
    });

    it('should_partition_arena_into_disjoint_occupied_entries_and_empty_coordinates', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create();

      // When (Act)
      api.givenArenaWithTwoOccupiedCells();

      // Then (Assert)
      expect(api.occupiedEntriesSummary).toHaveLength(2);
      expect(api.occupiedEntriesSummary).toEqual(
        expect.arrayContaining([
          { key: '0,0', id: 'c1' },
          { key: '1,-1', id: 'c2' },
        ]),
      );
      expect(api.emptyCoordKeys).toHaveLength(17);
      expect(api.emptyCoordKeys).not.toContain('0,0');
      expect(api.emptyCoordKeys).not.toContain('1,-1');
    });
  });

  describe('spatial line extraction across three hex axes (FR-005 Hexa Lines)', () => {
    it('should_extract_five_parallel_lines_along_q_axis_holding_constant_r', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenEmptyRadius2Arena();

      // When (Act)
      api.whenExtractingLinesAlongQAxis();

      // Then (Assert)
      expect(api.lines).toHaveLength(5);
      const totalCells = api.lines.reduce((sum, line) => sum + line.length, 0);
      expect(totalCells).toBe(19);
      api.lines.forEach((line) => {
        const expectedR = line[0].r;
        expect(line.every((cell) => cell.r === expectedR)).toBe(true);
      });
    });

    it('should_extract_five_parallel_lines_along_r_axis_holding_constant_q', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenEmptyRadius2Arena();

      // When (Act)
      api.whenExtractingLinesAlongRAxis();

      // Then (Assert)
      expect(api.lines).toHaveLength(5);
      const totalCells = api.lines.reduce((sum, line) => sum + line.length, 0);
      expect(totalCells).toBe(19);
      api.lines.forEach((line) => {
        const expectedQ = line[0].q;
        expect(line.every((cell) => cell.q === expectedQ)).toBe(true);
      });
    });

    it('should_extract_five_parallel_lines_along_s_axis_holding_constant_s', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenEmptyRadius2Arena();

      // When (Act)
      api.whenExtractingLinesAlongSAxis();

      // Then (Assert)
      expect(api.lines).toHaveLength(5);
      const totalCells = api.lines.reduce((sum, line) => sum + line.length, 0);
      expect(totalCells).toBe(19);
      api.lines.forEach((line) => {
        const expectedS = line[0].s;
        expect(line.every((cell) => cell.s === expectedS)).toBe(true);
      });
    });

    it('should_sort_cells_spatially_in_ascending_q_order_within_q_axis_lines', () => {
      // Given (Arrange)
      const api = HexBoardTestAPI.create().givenEmptyRadius2Arena();

      // When (Act)
      api.whenExtractingLinesAlongQAxis();

      // Then (Assert)
      api.lines.forEach((line) => {
        for (let i = 0; i < line.length - 1; i++) {
          expect(line[i].q).toBeLessThan(line[i + 1].q);
        }
      });
    });
  });
});
