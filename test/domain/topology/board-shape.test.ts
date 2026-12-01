import { BoardShapeTestAPI } from '../../_support/topology/board-shape-test-api';
import { HexCoordMother } from '../../_support/topology/hex-coord-mother';

describe('BoardShape Value Object (Variant Arena Boundaries)', () => {
  describe('regular hexagonal arenas (FR-003, FR-014, FR-019)', () => {
    it('should_contain_only_origin_cell_when_creating_radius_0_shape', () => {
      // Given (Arrange)
      const api = BoardShapeTestAPI.create();

      // When (Act)
      api.givenSingleCellHexagonalShape();

      // Then (Assert)
      expect(api.cellCount).toBe(1);
      expect(api.containsOrigin()).toBe(true);
      expect(api.containsCoordinate(1, 0)).toBe(false);
    });

    it('should_contain_19_cells_and_boundary_extremes_when_creating_radius_2_sort_merge_arena', () => {
      // Given (Arrange)
      const api = BoardShapeTestAPI.create();

      // When (Act)
      api.givenRadius2SortMergeShape();

      // Then (Assert)
      expect(api.cellCount).toBe(19);
      expect(api.radius).toBe(2);
      expect(api.containsOrigin()).toBe(true);
      expect(api.containsAllRadius2Extremes()).toBe(true);
      expect(api.containsAnyOutsideRadius2()).toBe(false);
    });

    it('should_contain_61_cells_when_creating_radius_4_lines_arena', () => {
      // Given (Arrange)
      const api = BoardShapeTestAPI.create();

      // When (Act)
      api.givenRadius4LinesShape();

      // Then (Assert)
      expect(api.cellCount).toBe(61);
      expect(api.radius).toBe(4);
      expect(api.containsRadius4EastEdge()).toBe(true);
      expect(api.containsOutsideRadius4()).toBe(false);
    });

    it('should_reject_negative_radius_with_domain_error', () => {
      // Given (Arrange)
      const api = BoardShapeTestAPI.create();

      // When (Act)
      api.whenCreatingWithNegativeRadius(-1);

      // Then (Assert)
      expect(api.errorMessage).toMatch(/radius.*positive/i);
    });
  });

  describe('custom irregular puzzle figures (FR-008 Hexa Fit)', () => {
    it('should_build_custom_figure_containing_exact_tri_hex_cells', () => {
      // Given (Arrange)
      const api = BoardShapeTestAPI.create();

      // When (Act)
      api.givenTriHexFitFigure();

      // Then (Assert)
      expect(api.cellCount).toBe(3);
      for (const cell of HexCoordMother.triHexCluster()) {
        expect(api.containsCoordinate(cell.q, cell.r)).toBe(true);
      }
      expect(api.containsCoordinate(1, 1)).toBe(false);
    });

    it('should_deduplicate_repeated_coordinates_when_building_custom_figure', () => {
      // Given (Arrange)
      const api = BoardShapeTestAPI.create();

      // When (Act)
      api.whenCreatingCustomShapeWithDuplicates();

      // Then (Assert)
      expect(api.cellCount).toBe(2);
    });

    it('should_reject_empty_coordinate_collection_when_building_custom_figure', () => {
      // Given (Arrange)
      const api = BoardShapeTestAPI.create();

      // When (Act)
      api.whenCreatingEmptyCustomShape();

      // Then (Assert)
      expect(api.errorMessage).toMatch(/empty/i);
    });
  });

  describe('immutability invariant', () => {
    it('should_prevent_external_mutation_when_exported_coordinate_list_is_modified', () => {
      // Given (Arrange)
      const api = BoardShapeTestAPI.create()
        .givenRadius1HexagonalShape()
        .whenExtractingAllPlayableCoordinates();

      // When (Act)
      api.whenMutatingExtractedCoordinatesExternally();

      // Then (Assert)
      expect(api.extractedCount).toBe(8);
      expect(api.cellCount).toBe(7);
      expect(api.containsOutsideArenaSentinel()).toBe(false);
    });
  });
});
