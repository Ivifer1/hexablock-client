import { TopologyStoryAPI } from '../../support/topology/topology-story-api';

describe('Hexagonal position behavior', () => {
  it('should_move_a_piece_clockwise_to_its_adjacent_position', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();
    api
      .givenEastAnchor();

    // When (Act)
    api
      .whenRotatingAnchor();

    // Then (Assert)
    api
      .thenClockwiseRotationMovesPosition();
  });

  it('should_measure_distance_symmetrically_between_positions', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();
    api
      .givenDistanceTarget(1, 0);

    // When (Act)
    api
      .whenMeasuringDistance();

    // Then (Assert)
    api
      .thenDistanceMatchesExpected();
  });

  it('should_return_only_adjacent_neighbors_for_a_position', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();
    api
      .givenInteriorAnchor(1, 2);

    // When (Act)
    api
      .whenQueryingNeighbors();

    // Then (Assert)
    api
      .thenNeighborsAreAdjacent();
  });

  it('should_find_positions_in_requested_directions_from_an_anchor', () => {
    // Given (Arrange)
    const api = TopologyStoryAPI.create();
    api
      .givenOriginAnchor();

    // When (Act)
    api
      .whenQueryingDirections();

    // Then (Assert)
    api
      .thenRequestedNeighborsAreAvailable();
  });
});
