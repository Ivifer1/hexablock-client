import { TopologyStoryAPI } from '../../support/topology/topology-story-api';

describe('Hex topology geometry contracts', () => {
  it('should_expose_six_unique_unit_directions', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();

    // When (Act)
    api.whenQueryingDirections();

    // Then (Assert)
    api.thenSixUniqueDirectionsAreAvailable();
  });

  it('should_pair_each_direction_with_its_opposite', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();

    // When (Act)
    api.whenQueryingDirections();

    // Then (Assert)
    api.thenDirectionsHaveOppositePairs();
  });

  it('should_preserve_full_circle_rotation_symmetry', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();
    api.givenEastAnchor();

    // When (Act)
    api.whenRotatingAnchor();

    // Then (Assert)
    api.thenClockwiseRotationPreservesSymmetry();
  });

  it('should_preserve_origin_distance_across_all_rotation_steps', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();
    api.givenInteriorAnchor(3, -2);

    // When (Act)
    api.whenRotatingFullCircle();

    // Then (Assert)
    api.thenRotationPreservesDistance();
  });

  it('should_project_a_contiguous_line_along_a_requested_direction', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();
    api.givenOriginAnchor();

    // When (Act)
    api.whenProjectingLine();

    // Then (Assert)
    api.thenLineIsContiguous();
  });

  it('should_group_opposite_directions_on_three_hex_axes', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();

    // When (Act)
    api.whenQueryingDirections();

    // Then (Assert)
    api.thenDirectionsMatchTheirThreeAxes();
  });
});
