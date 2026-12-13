import { TopologyStoryAPI } from '../../support/topology/topology-story-api';

describe('Hexagonal position behavior', () => {
  it('should_move_piece_clockwise_to_adjacent_position_when_rotating_by_one_step', () => {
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

  it('should_measure_distance_symmetrically_when_computing_between_two_positions', () => {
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

  it('should_return_only_adjacent_neighbors_when_querying_an_interior_position', () => {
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

  it('should_find_neighbor_positions_when_querying_directions_from_an_anchor', () => {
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
