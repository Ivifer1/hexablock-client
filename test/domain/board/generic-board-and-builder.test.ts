import { GenericBoardBuilderTestAPI } from '../../_support/board/generic-board-builder-test-api';

describe('Generic Board, BoardBuilder & Remaining Engine Contracts (C-001, C-003, C-006)', () => {
  describe('Geometry-Agnostic Board & BoardBuilder (Non-Hexagonal Proof)', () => {
    it('should_build_and_query_a_triangular_board_without_duplicating_board_logic', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenBuildingTriangleBoardWithPreloadedCells();

      // Then (Assert)
      expect(api.triangleCellCount).toBe(4);
      expect(api.triangleOccupiedCount).toBe(2);
      expect(api.triangleEmptyCount).toBe(2);
      expect(api.triangleValueAt(0, 0)).toBe(10);
      expect(api.triangleValueAt(2, 0)).toBe(30);
      expect(api.triangleValueAt(1, 0)).toBeUndefined();
      expect(api.triangleLineLength).toBe(3);
    });

    it('should_reject_building_a_board_when_shape_or_topology_is_missing', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenBuildingBoardWithoutShape().errorMessage).toMatch(/requires a board shape/i);
      expect(api.whenBuildingBoardWithoutTopology().errorMessage).toMatch(/requires a topology/i);
    });
  });

  describe('HexBoardBuilder Specialization', () => {
    it('should_build_immutable_hex_board_step_by_step_with_default_hex_topology', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenBuildingHexBoardWithHexBuilder();

      // Then (Assert)
      expect(api.hexBoardCellCount).toBe(19);
      expect(api.hexBoardOccupiedCount).toBe(2);
      expect(api.hexValueAt(0, 0)).toBe(42);
      expect(api.hexValueAt(1, 0)).toBe(8);
    });

    it('should_reject_out_of_bounds_cells_when_building_hex_board', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenBuildingHexBoardWithOutOfBoundsCell();

      // Then (Assert)
      expect(api.errorMessage).toMatch(/outside the board shape/i);
    });
  });

  describe('IGridGeometryFactory Integration with BoardBuilder', () => {
    it('should_build_regular_triangular_board_from_triangle_geometry_factory', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act) — radius 2 triangle has 1 + 2 + 3 = 6 cells
      api.whenBuildingRegularTriangleBoardViaFactory(2);

      // Then (Assert)
      expect(api.triangleCellCount).toBe(6);
      expect(api.triangleOccupiedCount).toBe(1);
      expect(api.triangleValueAt(0, 0)).toBe(99);
    });

    it('should_build_regular_hexagonal_board_from_hex_geometry_factory', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act) — radius 2 hexagon has 19 cells
      api.whenBuildingRegularHexBoardViaFactory(2);

      // Then (Assert)
      expect(api.hexBoardCellCount).toBe(19);
      expect(api.hexBoardOccupiedCount).toBe(1);
      expect(api.hexValueAt(0, 0)).toBe(7);
    });

    it('should_throw_domain_error_when_requesting_regular_shape_without_geometry_factory', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenCallingWithRegularShapeWithoutGeometryFactory();

      // Then (Assert)
      expect(api.errorMessage).toMatch(/requires an IGridGeometryFactory/i);
    });
  });

  describe('Bounded Generic IMergeable & Abstract Factory (C-003, C-006)', () => {
    it('should_merge_compatible_tiles_and_return_undefined_for_incompatible_tiles', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.whenMergingTiles(4, 4).mergedTileRank).toBe(8);
      expect(api.whenMergingTiles(4, 8).mergedTileRank).toBeUndefined();
    });

    it('should_wire_generic_engine_and_progress_model_from_abstract_factory_without_variant_conditionals', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenAssemblingEngineFromAbstractFactoryAndPlayingTwoMoves();

      // Then (Assert)
      expect(api.factoryEvaluatedScore).toBe(25);
      expect(api.factoryEvaluatedGoalCompleted).toBe(true);
      expect(api.factoryEvaluatedStars).toBe(3);
      expect(api.factoryHasMoreUndoAfterSingleStep).toBe(false);
    });
  });

  describe('BoardCell GoF State (EmptyCellState <-> OccupiedCellState) & IBoard', () => {
    it('should_transition_cell_immutably_between_empty_and_occupied_states_through_iboard', () => {
      // Given (Arrange)
      const api = GenericBoardBuilderTestAPI.create();

      // When (Act)
      api.whenTransitioningBoardCellThroughEmptyAndOccupiedStates();

      // Then (Assert)
      expect(api.wasCellEmptyBeforePlace).toBe(true);
      expect(api.wasClearingEmptyCellNoOp).toBe(true);
      expect(api.wasCellOccupiedAfterPlace).toBe(true);
      expect(api.placedCellValue).toBe(77);
      expect(api.wasCellEmptyAfterClear).toBe(true);
      expect(api.wasBoardCellOccupiedThroughIBoard).toBe(true);
    });
  });
});
