import { MergeTestAPI } from '../../../support/variants/hexa-merge/merge.test-api';
import { MergeMother } from '../../../support/variants/hexa-merge/merge.mother';

describe('Hexa Merge gameplay (FR-019..FR-024)', () => {
  it('should_slide_to_east_edge_and_spawn_one_tile_when_direction_is_east', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.centerTile(MergeMother.east()));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenTileReachesEdge(2, 0);
  });

  it('should_slide_to_west_edge_and_spawn_one_tile_when_direction_is_west', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.centerTile(MergeMother.west()));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenTileReachesEdge(-2, 0);
  });

  it('should_slide_to_northeast_edge_and_spawn_one_tile_when_direction_is_northeast', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.centerTile(MergeMother.northeast()));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenTileReachesEdge(2, -2);
  });

  it('should_slide_to_southwest_edge_and_spawn_one_tile_when_direction_is_southwest', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.centerTile(MergeMother.southwest()));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenTileReachesEdge(-2, 2);
  });

  it('should_slide_to_northwest_edge_and_spawn_one_tile_when_direction_is_northwest', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.centerTile(MergeMother.northwest()));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenTileReachesEdge(0, -2);
  });

  it('should_slide_to_southeast_edge_and_spawn_one_tile_when_direction_is_southeast', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.centerTile(MergeMother.southeast()));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenTileReachesEdge(0, 2);
  });

  it('should_reject_without_effects_when_slide_cannot_change_board', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.blockedEast());

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenSlideIsRejectedWithoutEffects();
  });

  it('should_award_twelve_points_when_two_pairs_merge', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.twoPairs());

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenBothPairsEarnTwelvePoints();
  });

  it('should_report_2048_and_continue_when_target_is_reached_in_endless_mode', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.nearTarget(false));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenMilestoneDoesNotEndTheGame();
  });

  it('should_win_when_target_is_reached_in_objective_mode', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.nearTarget(true));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenTargetWinsTheGame();
  });

  it('should_lose_when_valid_slide_fills_board_without_mergeable_neighbors', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.nearDefeat());

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenFullBoardLosesTheGame();
  });

  it('should_reset_chain_when_unrelated_pair_merges', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.unrelatedPair());

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenChainIs(1);
  });

  it('should_report_chain_1_when_merged_tile_is_reused_after_0_turns', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.chainAfter(0));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenChainIs(1);
  });

  it('should_report_chain_2_when_merged_tile_is_reused_after_1_turns', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.chainAfter(1));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenChainIs(2);
  });

  it('should_report_chain_3_when_merged_tile_is_reused_after_2_turns', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.chainAfter(2));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenChainIs(3);
  });

  it('should_report_chain_4_when_merged_tile_is_reused_after_3_turns', () => {
    // Given (Arrange)
    const api = MergeTestAPI.create();
    api
      .givenGame(MergeMother.chainAfter(3));

    // When (Act)
    api
      .whenSliding();

    // Then (Assert)
    api
      .thenChainIs(4);
  });

});
