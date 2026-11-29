import { HexGridLayoutTestAPI } from '../../_support/board/board-renderer-test-api';

describe('HexGridLayout (Bridge Concrete Implementor — TAB-01 / TAB-03)', () => {
  it('should_project_six_vertices_around_origin_when_laying_out_hex_center_cell', () => {
    // Given (Arrange)
    const api = new HexGridLayoutTestAPI()
      .givenOrientation('pointy-top')
      .givenCellSize(50);

    // When (Act)
    api.whenProjectingCell(0, 0, 1);

    // Then (Assert)
    expect(api.geometryId).toBe('hex-pointy');
    expect(api.center).toEqual({ x: 0, y: 0 });
    expect(api.vertices).toHaveLength(6);
    for (const vertex of api.vertices) {
      expect(Math.hypot(vertex.x, vertex.y)).toBeCloseTo(50, 5);
    }
  });

  it('should_rotate_vertex_angles_when_switching_between_pointy_and_flat_top', () => {
    // Given (Arrange)
    const pointy = new HexGridLayoutTestAPI().givenOrientation('pointy-top').givenCellSize(40);
    const flat = new HexGridLayoutTestAPI().givenOrientation('flat-top').givenCellSize(40);

    // When (Act)
    pointy.whenProjectingCell(0, 0, 1);
    flat.whenProjectingCell(0, 0, 1);

    // Then (Assert)
    expect(flat.geometryId).toBe('hex-flat');
    expect(flat.vertices[0].x).toBeCloseTo(40, 5);
    expect(flat.vertices[0].y).toBeCloseTo(0, 5);
    expect(pointy.vertices[0].x).toBeCloseTo(40 * Math.cos(-Math.PI / 6), 5);
    expect(pointy.vertices[0].y).toBeCloseTo(40 * Math.sin(-Math.PI / 6), 5);
  });

  it('should_resolve_exact_hex_coord_when_point_falls_inside_valid_cell', () => {
    // Given (Arrange)
    const api = new HexGridLayoutTestAPI()
      .givenOrientation('pointy-top')
      .givenRegularHexShape(2)
      .givenCellSize(40);

    // When (Act)
    api.whenResolvingCenterOf(1, -1, { x: 5, y: -4 });

    // Then (Assert)
    expect(api.resolvedCoordKey).toBe('1,-1');
  });

  it('should_resolve_exact_hex_coord_when_using_flat_top_orientation', () => {
    // Given (Arrange)
    const api = new HexGridLayoutTestAPI()
      .givenOrientation('flat-top')
      .givenRegularHexShape(2)
      .givenCellSize(40);

    // When (Act)
    api.whenResolvingCenterOf(-1, 2, { x: -3, y: 3 });

    // Then (Assert)
    expect(api.resolvedCoordKey).toBe('-1,2');
  });

  it('should_return_undefined_when_point_falls_outside_board_shape', () => {
    // Given (Arrange)
    const api = new HexGridLayoutTestAPI()
      .givenOrientation('pointy-top')
      .givenRegularHexShape(2)
      .givenCellSize(40);

    // When (Act)
    api.whenResolvingPoint({ x: 5000, y: 5000 });

    // Then (Assert)
    expect(api.resolvedCoordKey).toBeUndefined();
  });

  it('should_compute_positive_bounding_box_when_given_radius_2_radius_4_or_arbitrary_shape', () => {
    // Given (Arrange)
    const radius2 = new HexGridLayoutTestAPI().givenRegularHexShape(2).givenCellSize(30);
    const radius4 = new HexGridLayoutTestAPI().givenRegularHexShape(4).givenCellSize(30);
    const arbitrary = new HexGridLayoutTestAPI()
      .givenArbitraryHexShape([
        [0, 0],
        [1, 0],
        [0, 1],
      ])
      .givenCellSize(30);

    // When (Act)
    radius2.whenComputingBounds();
    radius4.whenComputingBounds();
    arbitrary.whenComputingBounds();

    // Then (Assert)
    expect(radius2.bounds!.width).toBeGreaterThan(0);
    expect(radius2.bounds!.height).toBeGreaterThan(0);
    expect(radius4.bounds!.width).toBeGreaterThan(radius2.bounds!.width);
    expect(radius4.bounds!.height).toBeGreaterThan(radius2.bounds!.height);
    expect(arbitrary.bounds!.width).toBeGreaterThan(0);
    expect(arbitrary.bounds!.height).toBeGreaterThan(0);
  });
});
