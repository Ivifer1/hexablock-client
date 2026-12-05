import { HexaMergeTestAPI } from '../../../_support/variants/hexa-merge/hexa-merge-test-api';

describe('HexMergeSlideGeometryStrategy (FR-019)', () => {
  it('should_partition_radius_2_board_into_5_disjoint_lines_covering_all_19_cells_for_each_of_6_directions', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();
    const directions = HexaMergeTestAPI.allDirections();

    // When & Then (Act & Assert)
    expect(directions).toHaveLength(6);

    for (const direction of directions) {
      const lines = api.getRadius2SlideLines(direction);
      const flattened = lines.flat();
      const unique = new Set(flattened);

      expect(lines).toHaveLength(5);
      expect(flattened).toHaveLength(19);
      expect(unique.size).toBe(19);
      expect(lines.map((l) => l.length).sort((a, b) => a - b)).toEqual([3, 4, 4, 5, 3].sort((a, b) => a - b));
    }
  });

  it('should_order_each_slide_line_from_leading_edge_backward_for_east_and_west', () => {
    // Given (Arrange)
    const api = HexaMergeTestAPI.create();
    const Dir = HexaMergeTestAPI.directions();

    // When (Act)
    const eastCenterLine = api
      .getRadius2SlideLines(Dir.EAST)
      .find((line) => line.includes('0,0'));
    const westCenterLine = api
      .getRadius2SlideLines(Dir.WEST)
      .find((line) => line.includes('0,0'));

    // Then (Assert)
    expect(eastCenterLine).toEqual(['2,0', '1,0', '0,0', '-1,0', '-2,0']);
    expect(westCenterLine).toEqual(['-2,0', '-1,0', '0,0', '1,0', '2,0']);
  });
});
