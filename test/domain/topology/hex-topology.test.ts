import { TopologyTestAPI } from '../../_support/topology/topology-test-api';

describe('HexTopology Domain Service (Directions, Rotations, Distance & Axes)', () => {
  const dirs = TopologyTestAPI.directionsAndAxes();

  describe('hexagonal unit directions and symmetry', () => {
    it('should_provide_six_unique_unit_directions_when_querying_hex_grid', () => {
      // Given (Arrange)
      const api = TopologyTestAPI.create();

      // When (Act)
      api.whenQueryingAllUnitDirections();

      // Then (Assert)
      expect(api.unitDirectionCount).toBe(6);
      expect(api.uniqueDirectionOffsetCount).toBe(6);
    });

    it('should_return_paired_opposite_directions_when_inverted', () => {
      // Given (Arrange)
      const api = TopologyTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.getOppositeOf(dirs.EAST)).toBe(dirs.WEST);
      expect(api.getOppositeOf(dirs.WEST)).toBe(dirs.EAST);
      expect(api.getOppositeOf(dirs.NORTHEAST)).toBe(dirs.SOUTHWEST);
      expect(api.getOppositeOf(dirs.SOUTHWEST)).toBe(dirs.NORTHEAST);
      expect(api.getOppositeOf(dirs.NORTHWEST)).toBe(dirs.SOUTHEAST);
      expect(api.getOppositeOf(dirs.SOUTHEAST)).toBe(dirs.NORTHWEST);
    });
  });

  describe('sixty-degree hexagonal piece rotations', () => {
    it('should_rotate_sixty_degrees_clockwise_and_support_full_circle_symmetry', () => {
      // Given (Arrange)
      const api = TopologyTestAPI.create().givenEastUnitAnchor();

      // When (Act)
      api.whenRotatingAnchor(1);

      // Then (Assert)
      expect(api.rotatedCoordinate).toEqual({ q: 1, r: -1, key: '1,-1' });
      expect(api.rotatedAliasKey).toBe('1,-1');
      expect(api.fullCircleKey).toBe(api.anchorKey);
      expect(api.counterClockwiseKey).toBe(api.equivalentClockwiseKey);
    });

    it('should_preserve_manhattan_distance_to_origin_across_all_six_rotation_steps', () => {
      // Given (Arrange)
      const api = TopologyTestAPI.create().givenInteriorAnchor(3, -2);
      const initialDistance = api.initialDistanceFromOrigin;

      // When (Act)
      api.whenRotatingAcrossAllSixSteps();

      // Then (Assert)
      expect(api.distancesAtEachRotationStep).toHaveLength(6);
      expect(api.distancesAtEachRotationStep.every((d) => d === initialDistance)).toBe(true);
    });
  });

  describe('grid distance and neighborhood queries', () => {
    it('should_measure_symmetric_hex_manhattan_distance_between_coordinates', () => {
      // Given (Arrange)
      const originToSelf = TopologyTestAPI.create().givenOriginAnchor().givenTargetCoordinate(0, 0);
      const originToNeighbor = TopologyTestAPI.create().givenOriginAnchor().givenTargetCoordinate(1, 0);
      const originToFarCorner = TopologyTestAPI.create().givenOriginAnchor().givenTargetCoordinate(3, -3);

      // When (Act) & Then (Assert)
      expect(originToSelf.distanceBetweenAnchorAndTarget).toBe(0);
      expect(originToNeighbor.distanceBetweenAnchorAndTarget).toBe(1);
      expect(originToNeighbor.symmetricDistanceBetweenTargetAndAnchor).toBe(1);
      expect(originToFarCorner.distanceBetweenAnchorAndTarget).toBe(3);
    });

    it('should_return_six_adjacent_neighbors_at_unit_distance_from_interior_cell', () => {
      // Given (Arrange)
      const api = TopologyTestAPI.create().givenInteriorAnchor(1, 2);

      // When (Act)
      api.whenQueryingNeighbors();

      // Then (Assert)
      expect(api.neighborDistances).toHaveLength(6);
      expect(api.neighborDistances.every((distance) => distance === 1)).toBe(true);
      expect(api.neighborAdjacencyFlags.every((adjacent) => adjacent)).toBe(true);
    });

    it('should_resolve_specific_adjacent_neighbor_along_requested_direction', () => {
      // Given (Arrange)
      const api = TopologyTestAPI.create().givenOriginAnchor();

      // When (Act) & Then (Assert)
      expect(api.eastNeighborKey).toBe('1,0');
      expect(api.northwestNeighborKey).toBe('0,-1');
    });
  });

  describe('three-axis line projection (for Hexa Lines)', () => {
    it('should_project_contiguous_line_with_constant_r_along_east_direction', () => {
      // Given (Arrange)
      const api = TopologyTestAPI.create().givenOriginAnchor();

      // When (Act)
      api.whenProjectingEastLine(4);

      // Then (Assert)
      expect(api.projectedLineCells.map((cell) => cell.key)).toEqual(['0,0', '1,0', '2,0', '3,0']);
      expect(api.projectedLineCells.every((cell) => cell.r === 0)).toBe(true);
    });

    it('should_map_opposite_direction_pairs_to_three_canonical_hex_axes', () => {
      // Given (Arrange)
      const api = TopologyTestAPI.create();

      // When (Act) & Then (Assert)
      expect(api.getAxisOf(dirs.EAST)).toBe(dirs.Q_AXIS);
      expect(api.getAxisOf(dirs.WEST)).toBe(dirs.Q_AXIS);
      expect(api.getAxisOf(dirs.NORTHWEST)).toBe(dirs.R_AXIS);
      expect(api.getAxisOf(dirs.SOUTHEAST)).toBe(dirs.R_AXIS);
      expect(api.getAxisOf(dirs.NORTHEAST)).toBe(dirs.S_AXIS);
      expect(api.getAxisOf(dirs.SOUTHWEST)).toBe(dirs.S_AXIS);
    });
  });
});
